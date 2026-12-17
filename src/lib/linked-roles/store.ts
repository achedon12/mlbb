import { botConfig, type BotConfig } from "@/lib/bot/config";
import { heroesBySlug } from "@/lib/data";
import { db } from "@/lib/db";
import { cardByDiscord } from "@/lib/discord-profile/store";
import { logError } from "@/lib/log";
import type { Lane } from "@/lib/types";
import { grantUsable, openGrant, putRoleConnection, renewGrant, sealGrant, type Grant } from "./discord";
import { roleConnectionBody } from "./metadata";

/**
 * Storage of the linked role grants (`RoleConnection`) and the push of the
 * values to Discord. Every caller fires and forgets through `syncLinkedRole`
 * or `dropLinkedRole`: Discord being slow or down never fails a card save.
 */

/** First lane of a hero on the site's sheet. */
export const laneOf = (slug: string): Lane | null => heroesBySlug.get(slug)?.lanes[0] ?? null;

export async function saveGrant(config: Pick<BotConfig, "sessionSecret">, discordKey: string, grant: Grant): Promise<void> {
  const sealed = sealGrant(config.sessionSecret, grant);
  await db().roleConnection.upsert({ where: { discordKey }, create: { discordKey, grant: sealed }, update: { grant: sealed } });
}

async function forgetGrant(discordKey: string): Promise<void> {
  await db().roleConnection.deleteMany({ where: { discordKey } });
}

/** A usable access token for this Discord account, renewed when needed; null without a grant (or a revoked one, then forgotten). */
async function accessToken(config: BotConfig, discordKey: string): Promise<string | null> {
  const row = await db().roleConnection.findUnique({ where: { discordKey }, select: { grant: true } });
  if (!row) return null;
  const grant = openGrant(config.sessionSecret, row.grant);
  if (!grant) {
    await forgetGrant(discordKey);
    return null;
  }
  if (grantUsable(grant)) return grant.access;
  const renewed = await renewGrant({ clientId: config.clientId, clientSecret: config.clientSecret, refresh: grant.refresh });
  if (!renewed) {
    await forgetGrant(discordKey);
    return null;
  }
  await saveGrant(config, discordKey, renewed);
  return renewed.access;
}

/**
 * Pushes the current values of this Discord account's card: "ok", or
 * "empty" when there is no card to take them from (none, or too old: the
 * roles go). "none" without a grant: the player never went through the
 * linked role flow (or revoked it), nothing to do.
 */
export async function pushLinkedRole(config: BotConfig, discordKey: string): Promise<"ok" | "empty" | "none" | "failed"> {
  const access = await accessToken(config, discordKey);
  if (!access) return "none";
  const body = roleConnectionBody(await cardByDiscord(discordKey), laneOf);
  const result = await putRoleConnection(config.clientId, access, body);
  if (result === "revoked") await forgetGrant(discordKey);
  if (result !== "ok") return result === "revoked" ? "none" : "failed";
  return Object.keys(body.metadata).length > 0 ? "ok" : "empty";
}

/**
 * One push at a time per Discord account: a refresh token is single use, two
 * renewals at once would leave one of them with a dead token.
 */
const running = new Map<string, Promise<unknown>>();

function serialized<T>(discordKey: string, task: () => Promise<T>): Promise<T> {
  const before = running.get(discordKey) ?? Promise.resolve();
  const next = before.catch(() => null).then(task);
  running.set(discordKey, next);
  void next.finally(() => {
    if (running.get(discordKey) === next) running.delete(discordKey);
  }).catch(() => null);
  return next;
}

/** After the card's figures or options changed: its values follow on Discord. Never throws. */
export function syncLinkedRole(discordKey: string): Promise<void> {
  const config = botConfig();
  if (!config) return Promise.resolve();
  return serialized(discordKey, () => pushLinkedRole(config, discordKey))
    .then(() => undefined)
    .catch((error) => logError("linked role sync failed", error));
}

/**
 * The card is gone (unlinked, moved to another Discord account, purged):
 * the values are cleared on Discord, which takes the roles away, and the
 * grant is forgotten. Never throws.
 */
export function dropLinkedRole(discordKey: string): Promise<void> {
  const config = botConfig();
  if (!config) return Promise.resolve();
  return serialized(discordKey, async () => {
    const access = await accessToken(config, discordKey);
    if (access) await putRoleConnection(config.clientId, access, roleConnectionBody(null, laneOf));
    await forgetGrant(discordKey);
  }).catch((error) => logError("linked role clear failed", error));
}

/** A grant left without a card this long is dropped: the player went through the flow and never linked (a week to do it). */
export const ORPHAN_GRACE_MS = 7 * 86_400_000;

/**
 * Chores: grants whose card is gone (purged after 30 days without new
 * figures, or never linked) are cleared and dropped. A hundred per round.
 */
export async function dropOrphanLinkedRoles(now = Date.now()): Promise<number> {
  const rows = await db().$queryRaw<{ discordKey: string }[]>`
    SELECT rc."discordKey" FROM "RoleConnection" rc
    WHERE rc."updatedAt" < ${new Date(now - ORPHAN_GRACE_MS)}
      AND NOT EXISTS (SELECT 1 FROM "ProfileCard" pc WHERE pc."discordKey" = rc."discordKey")
    LIMIT 100`;
  for (const { discordKey } of rows) await dropLinkedRole(discordKey);
  return rows.length;
}
