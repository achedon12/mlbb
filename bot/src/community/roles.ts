import { RESTJSONErrorCodes, Routes, type REST } from "discord.js";
import { log } from "../log.js";
import { classifyError, errorLabel } from "../managers/poster.js";

/**
 * The roles the bot gives in the official server (the week's champions, a
 * tournament's Oracle), over REST from the manager process. Every failure
 * (no Manage Roles, a role above the bot's own, a member gone) is logged and
 * skipped: a role never stops a post, and never crashes anything.
 */

export interface DiscordRole {
  id: string;
  name: string;
  position: number;
  managed?: boolean;
}

export interface RoleApi {
  list(guildId: string): Promise<DiscordRole[]>;
  create(guildId: string, role: { name: string; color: number }, reason: string): Promise<DiscordRole>;
  /** The highest position among the bot's own roles; null when unknown. */
  botTop(guildId: string): Promise<number | null>;
  move(guildId: string, roleId: string, position: number, reason: string): Promise<void>;
  add(guildId: string, userId: string, roleId: string, reason: string): Promise<void>;
  remove(guildId: string, userId: string, roleId: string, reason: string): Promise<void>;
}

export function restRoles(rest: REST, botId: string): RoleApi {
  return {
    async list(guildId) {
      return (await rest.get(Routes.guildRoles(guildId))) as DiscordRole[];
    },
    async create(guildId, role, reason) {
      return (await rest.post(Routes.guildRoles(guildId), { body: { name: role.name, color: role.color, mentionable: false, hoist: false }, reason })) as DiscordRole;
    },
    async botTop(guildId) {
      const [member, roles] = await Promise.all([
        rest.get(Routes.guildMember(guildId, botId)) as Promise<{ roles?: string[] }>,
        rest.get(Routes.guildRoles(guildId)) as Promise<DiscordRole[]>,
      ]);
      const mine = new Set(member.roles ?? []);
      const positions = roles.filter((r) => mine.has(r.id)).map((r) => r.position);
      return positions.length ? Math.max(...positions) : null;
    },
    async move(guildId, roleId, position, reason) {
      await rest.patch(Routes.guildRoles(guildId), { body: [{ id: roleId, position }], reason });
    },
    async add(guildId, userId, roleId, reason) {
      await rest.put(Routes.guildMemberRole(guildId, userId, roleId), { reason });
    },
    async remove(guildId, userId, roleId, reason) {
      await rest.delete(Routes.guildMemberRole(guildId, userId, roleId), { reason });
    },
  };
}

/**
 * The role remembered by id, else one of the same name, else a new one,
 * placed right under the bot's own role so its colour shows. Null when the
 * bot may not manage roles there.
 */
export async function ensureRole(
  api: RoleApi,
  guildId: string,
  rememberedId: string | null,
  wanted: { name: string; color: number },
  reason: string,
): Promise<{ id: string; created: boolean } | null> {
  try {
    const roles = await api.list(guildId);
    const known = (rememberedId && roles.find((r) => r.id === rememberedId)) || roles.find((r) => r.name === wanted.name && !r.managed);
    if (known) return { id: known.id, created: false };
    const role = await api.create(guildId, wanted, reason);
    try {
      const top = await api.botTop(guildId);
      if (top !== null && top > 1) await api.move(guildId, role.id, top - 1, reason);
    } catch (error) {
      // Left at the bottom: the role works, its colour may hide under others.
      log.warn("community role not moved up", { role: wanted.name, error: errorLabel(error) });
    }
    return { id: role.id, created: true };
  } catch (error) {
    log.warn("community role unavailable (Manage Roles missing?)", { role: wanted.name, error: errorLabel(error) });
    return null;
  }
}

/** A member who left the server: nothing to give or take any more. */
const gone = (error: unknown) => (error as { code?: unknown }).code === RESTJSONErrorCodes.UnknownMember;

/**
 * Gives `add` the role and takes it from `remove`, one call each. Returns
 * who holds it afterwards, as far as the bot knows: those it was given to,
 * those it was kept by, and those it could not be taken from (tried again
 * next time). A member gone counts as done.
 */
export async function applyRotation(
  api: RoleApi,
  guildId: string,
  roleId: string,
  change: { add: string[]; remove: string[]; keep: string[] },
  reason: string,
): Promise<{ holders: string[]; failed: number }> {
  const holders = [...change.keep];
  let failed = 0;
  for (const userId of change.remove) {
    try {
      await api.remove(guildId, userId, roleId, reason);
    } catch (error) {
      if (gone(error)) continue;
      failed++;
      holders.push(userId);
      log.warn("community role not removed", { error: errorLabel(error), kind: classifyError(error) });
    }
  }
  for (const userId of change.add) {
    try {
      await api.add(guildId, userId, roleId, reason);
      holders.push(userId);
    } catch (error) {
      if (gone(error)) continue;
      failed++;
      log.warn("community role not given", { error: errorLabel(error), kind: classifyError(error) });
    }
  }
  return { holders, failed };
}
