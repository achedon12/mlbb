import { RESTJSONErrorCodes, Routes, type REST } from "discord.js";
import { z } from "zod";
import { log } from "../log.js";

/**
 * Linked roles, in the official MLBBDex server only (`SUPPORT_GUILD_ID`).
 *
 * Discord's public API has no way for an app to set a role's Linked Roles
 * requirements (the role's "Links" tab): those are configured by hand in
 * the server settings. So the bot does it itself: it keeps a fixed set of
 * roles in that server (created when missing, recreated when deleted, never
 * duplicated: the site remembers their ids, so a rename by an admin is
 * kept), and gives each linked member the ones their card qualifies for
 * (decided by the site from the same values as the role connection), taking
 * away the others. Other servers are never touched.
 *
 * No permission is ever given to these roles. Missing Manage Roles, or a
 * role above the bot's own, costs a warning and that change only.
 */

export interface LinkedRoleSpec {
  key: string;
  name: string;
  color: number;
}

/** The roles kept in the official server: one rank (from Epic) and one main lane per member at most. */
export const LINKED_ROLE_SPECS: readonly LinkedRoleSpec[] = [
  { key: "rank_epic", name: "Epic", color: 0xf5c451 },
  { key: "rank_legend", name: "Legend", color: 0xffb84d },
  { key: "rank_mythic", name: "Mythic", color: 0xffab5e },
  { key: "rank_honor", name: "Mythical Honor", color: 0xff8c42 },
  { key: "rank_glory", name: "Mythical Glory", color: 0xff6b3d },
  { key: "rank_immortal", name: "Mythical Immortal", color: 0xff3d6b },
  { key: "lane_gold", name: "Gold Lane", color: 0xe6b422 },
  { key: "lane_exp", name: "EXP Lane", color: 0x4da3ff },
  { key: "lane_mid", name: "Mid Lane", color: 0xb06bff },
  { key: "lane_jungle", name: "Jungler", color: 0x3fbf6f },
  { key: "lane_roam", name: "Roamer", color: 0x7ee0b8 },
];
export const LINKED_ROLE_KEYS = LINKED_ROLE_SPECS.map((s) => s.key);

const snowflake = z.string().regex(/^\d{17,20}$/);
const key = z.string().refine((k) => LINKED_ROLE_KEYS.includes(k));

/**
 * What the site sends: the member, the roles they qualify for, and the ids it
 * remembers. `join`: the member's OAuth access token (scope `guilds.join`),
 * to add them to the server first when they are not in it. Never logged.
 */
export const linkedRolesBody = z.object({
  user: snowflake,
  want: z.array(key).max(LINKED_ROLE_KEYS.length),
  roles: z.record(z.string(), snowflake).refine((r) => Object.keys(r).every((k) => LINKED_ROLE_KEYS.includes(k))),
  join: z.string().min(1).max(500).optional(),
});
export type LinkedRolesInput = z.infer<typeof linkedRolesBody>;

export interface LinkedRolesResult {
  /** False: not a member of the official server (nothing was changed). */
  member: boolean;
  /** The ids to remember, created ones included. */
  roles: Record<string, string>;
  added: number;
  removed: number;
  /** Only when `join` was sent: the member was added just now, and the server's id. */
  joined?: boolean;
  guild?: string;
}

/**
 * Pure: the member's changes. Only the managed roles move: anything else the
 * member holds is left alone.
 */
export function roleChanges(managed: readonly string[], held: readonly string[], wanted: readonly string[]): { add: string[]; remove: string[] } {
  const has = new Set(held);
  const want = new Set(wanted.filter((id) => managed.includes(id)));
  return {
    add: [...want].filter((id) => !has.has(id)),
    remove: managed.filter((id) => has.has(id) && !want.has(id)),
  };
}

/** Pure: the specs whose remembered role is missing (never created, or deleted since). */
export function missingRoles(remembered: Record<string, string>, existing: ReadonlySet<string>): LinkedRoleSpec[] {
  return LINKED_ROLE_SPECS.filter((s) => !remembered[s.key] || !existing.has(remembered[s.key]!));
}

const codeOf = (error: unknown) => (error as { code?: unknown }).code;
const REASON = "MLBBDex linked roles";

/** The slice of discord.js's REST client used here (a fake in the tests). */
export type RoleRest = Pick<REST, "get" | "post" | "put" | "delete">;

const notMember = (error: unknown) => codeOf(error) === RESTJSONErrorCodes.UnknownMember || codeOf(error) === RESTJSONErrorCodes.UnknownUser;

/**
 * Adds the user to the server with their own `guilds.join` token. The error
 * is never passed on: discord.js keeps the request body, token included.
 */
async function addMember(rest: RoleRest, guildId: string, user: string, token: string): Promise<boolean> {
  try {
    await rest.put(Routes.guildMember(guildId, user), { body: { access_token: token } });
    return true;
  } catch (error) {
    log.warn("linked role member not added", { code: codeOf(error) });
    return false;
  }
}

export async function applyLinkedRoles(rest: RoleRest, guildId: string, input: LinkedRolesInput): Promise<LinkedRolesResult> {
  let joined = false;
  let member: { roles: string[] };
  try {
    member = (await rest.get(Routes.guildMember(guildId, input.user))) as { roles: string[] };
  } catch (error) {
    if (!notMember(error)) throw error;
    if (!input.join || !(await addMember(rest, guildId, input.user, input.join))) {
      return { member: false, roles: input.roles, added: 0, removed: 0, ...(input.join ? { joined: false, guild: guildId } : {}) };
    }
    joined = true;
    member = (await rest.get(Routes.guildMember(guildId, input.user))) as { roles: string[] };
  }

  const roles = { ...input.roles };
  const existing = new Set(((await rest.get(Routes.guildRoles(guildId))) as { id: string }[]).map((r) => r.id));
  for (const spec of missingRoles(roles, existing)) {
    try {
      const created = (await rest.post(Routes.guildRoles(guildId), {
        body: { name: spec.name, color: spec.color, hoist: false, mentionable: false, permissions: "0" },
        reason: REASON,
      })) as { id: string };
      roles[spec.key] = created.id;
      existing.add(created.id);
    } catch (error) {
      log.warn("linked role not created", { role: spec.key, code: codeOf(error) });
      delete roles[spec.key];
    }
  }

  const managed = LINKED_ROLE_KEYS.map((k) => roles[k]).filter((id): id is string => Boolean(id));
  const wanted = input.want.map((k) => roles[k]).filter((id): id is string => Boolean(id));
  const { add, remove } = roleChanges(managed, member.roles, wanted);
  let added = 0;
  let removed = 0;
  for (const id of add) {
    try {
      await rest.put(Routes.guildMemberRole(guildId, input.user, id), { reason: REASON });
      added++;
    } catch (error) {
      log.warn("linked role not given", { code: codeOf(error) });
    }
  }
  for (const id of remove) {
    try {
      await rest.delete(Routes.guildMemberRole(guildId, input.user, id), { reason: REASON });
      removed++;
    } catch (error) {
      log.warn("linked role not removed", { code: codeOf(error) });
    }
  }
  return { member: true, roles, added, removed, ...(input.join ? { joined, guild: guildId } : {}) };
}

/**
 * One at a time, and with the latest ids this process saw over the ones the
 * site sent: two members linking together must not both create the missing
 * roles (the second request left the site before the first one's ids were
 * saved).
 */
export function serializedLinkedRoles(rest: RoleRest, guildId: string | undefined) {
  let queue: Promise<unknown> = Promise.resolve();
  let known: Record<string, string> = {};
  return (input: LinkedRolesInput): Promise<LinkedRolesResult | null> => {
    if (!guildId) return Promise.resolve(null);
    const next = queue
      .catch(() => null)
      .then(async () => {
        const result = await applyLinkedRoles(rest, guildId, { ...input, roles: { ...input.roles, ...known } });
        if (result.member) known = result.roles;
        return result;
      });
    queue = next;
    return next;
  };
}
