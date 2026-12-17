import { botConfig, type BotConfig } from "@/lib/bot/config";
import { heroesBySlug } from "@/lib/data";
import { db } from "@/lib/db";
import { cardByDiscord } from "@/lib/discord-profile/store";
import { logError } from "@/lib/log";
import type { Lane } from "@/lib/types";
import { applyLinkedRoles } from "@/lib/bot/client";
import { deleteRoleConnection, grantUser, grantUsable, openGrant, putRoleConnection, renewGrant, sealGrant, type Grant } from "./discord";
import { plannedRoleKeys, roleConnectionBody } from "./metadata";

/**
 * Storage of the linked role grants (`RoleConnection`) and the push of the
 * values to Discord. Every caller fires and forgets through `syncLinkedRole`
 * or `dropLinkedRole`: Discord being slow or down never fails a card save.
 *
 * Linked roles are for the official MLBBDex server only. Discord shows the
 * app in every server's Linked Roles menu and cannot be told otherwise, so
 * membership is checked here, by the bot (its token, `SUPPORT_GUILD_ID`),
 * before anything is pushed: outside that server, the connection is removed
 * and no value is kept on Discord. In that server, the bot also gives the
 * member its own roles from the same values (Discord's API cannot set a
 * role's Linked Roles requirements, so the server's roles do not depend on
 * an admin setting them up).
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

/** The ids of the bot's roles in the official server, as last answered by the bot. */
async function roleSlots(): Promise<Record<string, string>> {
  const rows = await db().linkedRoleSlot.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.roleId]));
}

async function keepRoleSlots(before: Record<string, string>, after: Record<string, string>): Promise<void> {
  for (const [key, roleId] of Object.entries(after)) {
    if (before[key] !== roleId) await db().linkedRoleSlot.upsert({ where: { key }, create: { key, roleId }, update: { roleId } });
  }
}

/** The bot gives the member the roles in `want` and takes the others; null when it could not tell (down, no official server). */
async function applyRoles(config: BotConfig, user: string, want: string[]): Promise<boolean | null> {
  const before = await roleSlots();
  const result = await applyLinkedRoles(config, { user, want, roles: before }).catch(() => null);
  if (!result) return null;
  await keepRoleSlots(before, result.roles);
  return result.member;
}

/**
 * Pushes the current values of this Discord account's card: "ok", or
 * "empty" when there is no card to take them from (none, or too old: the
 * roles go). "outside": not a member of the official server, the connection
 * is removed. "none" without a grant: the player never went through the
 * linked role flow (or revoked it), nothing to do. "failed": Discord or the
 * bot did not answer, nothing changed.
 */
export async function pushLinkedRole(config: BotConfig, discordKey: string): Promise<"ok" | "empty" | "outside" | "none" | "failed"> {
  const access = await accessToken(config, discordKey);
  if (!access) return "none";
  const user = await grantUser(access);
  if (!user) return "failed";
  const body = roleConnectionBody(await cardByDiscord(discordKey), laneOf);
  const member = await applyRoles(config, user.id, plannedRoleKeys(body.metadata));
  if (member === null) return "failed";
  if (!member) {
    await deleteRoleConnection(config.clientId, access);
    return "outside";
  }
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
 * the bot takes its roles away in the official server, the connection is
 * removed from Discord, and the grant is forgotten. Never throws.
 */
export function dropLinkedRole(discordKey: string): Promise<void> {
  const config = botConfig();
  if (!config) return Promise.resolve();
  return serialized(discordKey, async () => {
    const access = await accessToken(config, discordKey);
    if (access) {
      const user = await grantUser(access).catch(() => null);
      if (user) await applyRoles(config, user.id, []);
      await deleteRoleConnection(config.clientId, access);
    }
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
