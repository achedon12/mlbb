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

export async function saveGrant(config: Pick<BotConfig, "sessionSecret">, discordKey: string, grant: Grant, discordId?: string): Promise<void> {
  const sealed = sealGrant(config.sessionSecret, grant);
  const id = discordId ? { discordId } : {};
  await db().roleConnection.upsert({ where: { discordKey }, create: { discordKey, grant: sealed, ...id }, update: { grant: sealed, ...id } });
}

/** A grant that can no longer be used, kept as a marker until the bot has taken the roles away. */
const RETIRED = "";

/**
 * The grant ends (revoked, card gone): the bot takes its roles away by the
 * stored Discord id, whatever state the OAuth token is in, and the row goes
 * only once that worked. Until then it stays, marked, and the chores try
 * again (`dropOrphanLinkedRoles`).
 */
async function retireGrant(config: BotConfig, discordKey: string, discordId: string | null): Promise<void> {
  const removed = discordId ? await applyRoles(config, discordId, []) : true;
  if (removed === null) await db().roleConnection.updateMany({ where: { discordKey }, data: { grant: RETIRED } });
  else await db().roleConnection.deleteMany({ where: { discordKey } });
}

type Access = { access: string | null; discordId: string | null; row: boolean };

/**
 * A usable access token for this Discord account, renewed when needed, and
 * the stored Discord id. A grant that cannot be opened or renewed is retired
 * (its roles taken away): no access token then.
 */
async function accessToken(config: BotConfig, discordKey: string): Promise<Access> {
  const row = await db().roleConnection.findUnique({ where: { discordKey }, select: { grant: true, discordId: true } });
  if (!row) return { access: null, discordId: null, row: false };
  const discordId = row.discordId ?? null;
  const grant = openGrant(config.sessionSecret, row.grant);
  if (!grant) {
    await retireGrant(config, discordKey, discordId);
    return { access: null, discordId, row: true };
  }
  if (grantUsable(grant)) return { access: grant.access, discordId, row: true };
  const renewed = await renewGrant({ clientId: config.clientId, clientSecret: config.clientSecret, refresh: grant.refresh });
  if (!renewed) {
    await retireGrant(config, discordKey, discordId);
    return { access: null, discordId, row: true };
  }
  await saveGrant(config, discordKey, renewed);
  return { access: renewed.access, discordId, row: true };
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

/**
 * The bot gives the member the roles in `want` and takes the others (adding
 * them to the server first with `join`, their access token); null when it
 * could not tell (down, no official server).
 */
async function applyRolesWith(config: BotConfig, user: string, want: string[], join?: string): Promise<{ member: boolean; guild: string | null } | null> {
  const before = await roleSlots();
  const result = await applyLinkedRoles(config, { user, want, roles: before, ...(join ? { join } : {}) }).catch(() => null);
  if (!result) return null;
  await keepRoleSlots(before, result.roles);
  return { member: result.member, guild: result.guild ?? null };
}

async function applyRoles(config: BotConfig, user: string, want: string[]): Promise<boolean | null> {
  return (await applyRolesWith(config, user, want))?.member ?? null;
}

/**
 * Pushes the current values of this Discord account's card: "ok", or
 * "empty" when there is no card to take them from (none, or too old: the
 * roles go). "outside": not a member of the official server, the connection
 * is removed. "none" without a grant: the player never went through the
 * linked role flow (or revoked it), nothing to do. "failed": Discord or the
 * bot did not answer, nothing changed.
 */
export type PushOutcome = "ok" | "empty" | "outside" | "none" | "failed";

export async function pushLinkedRole(config: BotConfig, discordKey: string): Promise<PushOutcome> {
  return (await pushWith(config, discordKey, false)).outcome;
}

/**
 * The "join with roles" flow: like `pushLinkedRole`, but someone outside the
 * official server is added to it first, with the grant's `guilds.join`.
 * `guild`: the server's id, as the bot answered it.
 */
export function joinAndPushLinkedRole(config: BotConfig, discordKey: string): Promise<{ outcome: PushOutcome; guild: string | null }> {
  return pushWith(config, discordKey, true);
}

async function pushWith(config: BotConfig, discordKey: string, join: boolean): Promise<{ outcome: PushOutcome; guild: string | null }> {
  let guild: string | null = null;
  const end = (outcome: PushOutcome) => ({ outcome, guild });
  const { access, discordId } = await accessToken(config, discordKey);
  if (!access) return end("none");
  const user = discordId ?? (await grantUser(access))?.id ?? null;
  if (!user) return end("failed");
  const body = roleConnectionBody(await cardByDiscord(discordKey), laneOf);
  const applied = await applyRolesWith(config, user, plannedRoleKeys(body.metadata), join ? access : undefined);
  if (applied === null) return end("failed");
  guild = applied.guild;
  if (!applied.member) {
    await deleteRoleConnection(config.clientId, access);
    return end("outside");
  }
  const result = await putRoleConnection(config.clientId, access, body);
  if (result === "revoked") {
    // The member removed the app: no connection any more, so no roles either.
    await retireGrant(config, discordKey, user);
    return end("none");
  }
  if (result !== "ok") return end("failed");
  return end(Object.keys(body.metadata).length > 0 ? "ok" : "empty");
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
 * the bot takes its roles away in the official server (by the stored id,
 * even when the OAuth token no longer works), the connection is removed
 * from Discord when the token still allows it, and the grant goes once the
 * roles are gone. Never throws.
 */
export function dropLinkedRole(discordKey: string): Promise<void> {
  const config = botConfig();
  if (!config) return Promise.resolve();
  return serialized(discordKey, async () => {
    const { access, discordId, row } = await accessToken(config, discordKey);
    if (!row || !access) return; // No grant, or already retired by accessToken.
    const user = discordId ?? (await grantUser(access).catch(() => null))?.id ?? null;
    await deleteRoleConnection(config.clientId, access).catch(() => false);
    await retireGrant(config, discordKey, user);
  }).catch((error) => logError("linked role clear failed", error));
}

/** A grant left without a card this long is dropped: the player went through the flow and never linked (a week to do it). */
export const ORPHAN_GRACE_MS = 7 * 86_400_000;

/**
 * Chores: grants whose card is gone (purged after 30 days without new
 * figures, or never linked) are dropped, and retired grants whose roles the
 * bot could not take away yet are tried again. A hundred per round.
 */
export async function dropOrphanLinkedRoles(now = Date.now()): Promise<number> {
  const rows = await db().$queryRaw<{ discordKey: string; discordId: string | null; retired: boolean }[]>`
    SELECT rc."discordKey", rc."discordId", rc."grant" = '' AS retired FROM "RoleConnection" rc
    WHERE rc."grant" = ''
       OR (rc."updatedAt" < ${new Date(now - ORPHAN_GRACE_MS)}
           AND NOT EXISTS (SELECT 1 FROM "ProfileCard" pc WHERE pc."discordKey" = rc."discordKey"))
    LIMIT 100`;
  const config = botConfig();
  for (const row of rows) {
    if (row.retired && config) await serialized(row.discordKey, () => retireGrant(config, row.discordKey, row.discordId)).catch(() => null);
    else await dropLinkedRole(row.discordKey);
  }
  return rows.length;
}
