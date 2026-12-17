import { RESTJSONErrorCodes } from "discord.js";
import type { AutoRoleCheck } from "../discord/auto-roles.js";
import { planRoleChange, type RoleChange } from "../discord/role-menus.js";
import { log } from "../log.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * Welcome onboarding, in any server that turns it on: a newcomer is greeted
 * with three pickers (languages, lanes, rank) giving them self-assignable
 * roles. The same pickers can be posted for everyone (`/community panel`).
 *
 * The roles are the bot's own: created in that server when missing, with
 * no permission, and remembered by id on the site (`onboardingRoles`), so a
 * role an admin renamed or recoloured is kept, never created twice. A role
 * that already exists under the exact same name is adopted instead of
 * duplicated. They are deliberately named apart from the linked roles
 * (verified rank and lane from the member's MLBB card, kept by another part
 * of the bot): a self-declared rank must never pass for a verified one.
 *
 * Before any change, the same checks as the role menus apply
 * (`checkGuildRoles`: Manage Roles, below the bot, not managed, no
 * dangerous permission), so an admin giving one of these roles a moderation
 * permission stops the bot from handing it out.
 */

export const ONBOARDING_GROUPS = ["lang", "lane", "rank"] as const;
export type OnboardingGroup = (typeof ONBOARDING_GROUPS)[number];

export interface OnboardingRoleSpec {
  key: string;
  group: OnboardingGroup;
  /** The role's name in the server (one language for everyone). */
  name: string;
  color: number;
  /** The option's emoji in the picker. */
  emoji: string;
}

export const ONBOARDING_ROLES: readonly OnboardingRoleSpec[] = [
  { key: "lang_en", group: "lang", name: "English", color: 0, emoji: "🇬🇧" },
  { key: "lang_fr", group: "lang", name: "Français", color: 0, emoji: "🇫🇷" },
  { key: "lang_it", group: "lang", name: "Italiano", color: 0, emoji: "🇮🇹" },
  { key: "lang_es", group: "lang", name: "Español", color: 0, emoji: "🇪🇸" },
  { key: "lang_id", group: "lang", name: "Bahasa Indonesia", color: 0, emoji: "🇮🇩" },
  { key: "lane_gold", group: "lane", name: "Plays Gold Lane", color: 0, emoji: "💰" },
  { key: "lane_exp", group: "lane", name: "Plays EXP Lane", color: 0, emoji: "🛡️" },
  { key: "lane_mid", group: "lane", name: "Plays Mid Lane", color: 0, emoji: "🔮" },
  { key: "lane_jungle", group: "lane", name: "Plays Jungle", color: 0, emoji: "🌿" },
  { key: "lane_roam", group: "lane", name: "Plays Roam", color: 0, emoji: "🧭" },
  { key: "rank_warrior", group: "rank", name: "Rank: Warrior", color: 0, emoji: "🥉" },
  { key: "rank_elite", group: "rank", name: "Rank: Elite", color: 0, emoji: "🥉" },
  { key: "rank_master", group: "rank", name: "Rank: Master", color: 0, emoji: "🥈" },
  { key: "rank_grandmaster", group: "rank", name: "Rank: Grandmaster", color: 0, emoji: "🥈" },
  { key: "rank_epic", group: "rank", name: "Rank: Epic", color: 0, emoji: "🥇" },
  { key: "rank_legend", group: "rank", name: "Rank: Legend", color: 0, emoji: "🥇" },
  { key: "rank_mythic", group: "rank", name: "Rank: Mythic", color: 0, emoji: "💎" },
  { key: "rank_honor", group: "rank", name: "Rank: Mythical Honor", color: 0, emoji: "💎" },
  { key: "rank_glory", group: "rank", name: "Rank: Mythical Glory", color: 0, emoji: "👑" },
  { key: "rank_immortal", group: "rank", name: "Rank: Mythical Immortal", color: 0, emoji: "👑" },
];

/** Languages and lanes: several at once; a rank: one. */
export const GROUP_MODE: Record<OnboardingGroup, "single" | "multiple"> = { lang: "multiple", lane: "multiple", rank: "single" };

export const specsOf = (group: OnboardingGroup): OnboardingRoleSpec[] => ONBOARDING_ROLES.filter((s) => s.group === group);
export const specByKey = (key: string): OnboardingRoleSpec | undefined => ONBOARDING_ROLES.find((s) => s.key === key);

/** Reason in the server's audit log. */
export const ONBOARDING_REASON = "MLBBDex onboarding roles";

/** Role names compared as Discord shows them to people: case and spacing aside. */
export const normalizeName = (name: string): string => name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

export interface ExistingRole {
  id: string;
  name: string;
}

export interface RolePlan {
  /** Every spec with a role: remembered, or adopted by name. */
  ids: Record<string, string>;
  /** Found by name (never remembered, or the remembered one deleted). */
  adopted: string[];
  /** No role at all: to create. */
  create: OnboardingRoleSpec[];
}

/**
 * Pure: which of these specs have a role in the server. The remembered id
 * first, whatever the role is called now (an admin's rename is kept); then a
 * role of exactly the spec's name, not already used for another spec; the
 * rest are to create.
 */
export function planRoles(specs: readonly OnboardingRoleSpec[], remembered: Readonly<Record<string, string>>, existing: readonly ExistingRole[]): RolePlan {
  const byId = new Set(existing.map((r) => r.id));
  const plan: RolePlan = { ids: {}, adopted: [], create: [] };
  const used = new Set<string>();
  for (const spec of specs) {
    const id = remembered[spec.key];
    if (id && byId.has(id)) {
      plan.ids[spec.key] = id;
      used.add(id);
    }
  }
  // Ids remembered for other keys are not up for adoption either.
  for (const id of Object.values(remembered)) if (byId.has(id)) used.add(id);
  for (const spec of specs) {
    if (plan.ids[spec.key]) continue;
    const wanted = normalizeName(spec.name);
    const match = existing.find((r) => !used.has(r.id) && normalizeName(r.name) === wanted);
    if (match) {
      plan.ids[spec.key] = match.id;
      plan.adopted.push(spec.key);
      used.add(match.id);
    } else {
      plan.create.push(spec);
    }
  }
  return plan;
}

/**
 * Pure: a member's change for one picker. The values picked (role ids)
 * become exactly their roles of that group: `planRoleChange`'s `set`, the
 * role menus' own rule. Null: a value that is not one of the group's.
 */
export function planGroupChange(group: OnboardingGroup, groupRoleIds: readonly string[], memberRoles: ReadonlySet<string>, picked: readonly string[]): RoleChange | null {
  return planRoleChange({ mode: GROUP_MODE[group], options: groupRoleIds.map((roleId) => ({ roleId })) }, memberRoles, { type: "set", values: picked });
}

// ─── Badges (shown on /lfg) ───────────────────────────────────────────

/** Rank names a member's role may carry: the linked (verified) roles' and the onboarding's, low to high. */
const RANK_NAMES: readonly (readonly string[])[] = [
  ["warrior", "guerrier"],
  ["elite", "élite"],
  ["master", "maître"],
  ["grandmaster", "grand maître"],
  ["epic", "épique"],
  ["legend", "légende"],
  ["mythic", "mythique", "mythic+", "mythique+"],
  ["mythical honor", "mythic honor", "honneur mythique"],
  ["mythical glory", "mythic glory", "gloire mythique"],
  ["mythical immortal", "mythic immortal", "immortel mythique"],
];
const LANE_NAMES = ["gold lane", "exp lane", "mid lane", "jungle", "jungler", "roam", "roamer", "gold", "exp", "mid"];

/** A rank's level (0 = Warrior) from a role name, or null. "Rank: Epic" and "Epic" both read. */
export function rankLevel(name: string): number | null {
  const n = normalizeName(name).replace(/^(rank|rang)\s*:\s*/, "");
  const level = RANK_NAMES.findIndex((names) => names.includes(n));
  return level < 0 ? null : level;
}

export const isLaneName = (name: string): boolean => LANE_NAMES.includes(normalizeName(name).replace(/^plays\s+/, ""));

export interface BadgeRole {
  id: string;
  name: string;
  /** Higher is above, as Discord orders roles. */
  position: number;
}

/**
 * Pure: the one role shown next to a member on an `/lfg` post. Their
 * highest rank (a verified one before a self-declared one of the same
 * level), else their highest lane role by position, else none.
 */
export function memberBadge(roles: readonly BadgeRole[], selfRoleIds: ReadonlySet<string> = new Set()): string | null {
  let best: { id: string; level: number; verified: boolean } | null = null;
  for (const role of roles) {
    const level = rankLevel(role.name);
    if (level === null) continue;
    const verified = !selfRoleIds.has(role.id);
    if (!best || level > best.level || (level === best.level && verified && !best.verified)) best = { id: role.id, level, verified };
  }
  if (best) return best.id;
  const lanes = roles.filter((r) => isLaneName(r.name)).sort((a, b) => b.position - a.position);
  return lanes[0]?.id ?? null;
}

// ─── Keeping the roles ────────────────────────────────────────────────

export type CreateRoleResult = { ok: true; id: string } | { ok: false; reason: "forbidden" | "failed" };

export interface OnboardingDiscord {
  /** The server's roles, null when it is not on this shard. */
  roles(guildId: string): ExistingRole[] | null;
  create(guildId: string, spec: OnboardingRoleSpec): Promise<CreateRoleResult>;
}

export interface OnboardingDeps {
  /** The remembered ids (from the site). */
  remembered(guildId: string): Promise<Record<string, string>>;
  /** Saves the whole map (to the site). */
  remember(guildId: string, ids: Record<string, string>): Promise<unknown>;
  discord: OnboardingDiscord;
}

export type EnsureResult = { ok: true; ids: Record<string, string> } | { ok: false; reason: "forbidden" | "failed" | "unknown_guild" };

export class OnboardingRoles {
  private readonly locks = new Map<string, Promise<unknown>>();

  constructor(private readonly deps: OnboardingDeps) {}

  /**
   * Every role of these groups exists, created when missing; their ids,
   * by key. One server at a time: two newcomers picking at once must not
   * create the same role twice.
   */
  ensure(guildId: string, groups: readonly OnboardingGroup[]): Promise<EnsureResult> {
    const previous = this.locks.get(guildId) ?? Promise.resolve();
    const run = previous.then(
      () => this.run(guildId, groups),
      () => this.run(guildId, groups),
    );
    const tail = run.catch(() => undefined);
    this.locks.set(guildId, tail);
    void tail.then(() => {
      if (this.locks.get(guildId) === tail) this.locks.delete(guildId);
    });
    return run;
  }

  private async run(guildId: string, groups: readonly OnboardingGroup[]): Promise<EnsureResult> {
    const existing = this.deps.discord.roles(guildId);
    if (!existing) return { ok: false, reason: "unknown_guild" };
    let remembered: Record<string, string>;
    try {
      remembered = await this.deps.remembered(guildId);
    } catch (error) {
      log.warn("onboarding roles not read", { error });
      return { ok: false, reason: "failed" };
    }
    const specs = ONBOARDING_ROLES.filter((s) => groups.includes(s.group));
    const plan = planRoles(specs, remembered, existing);
    const ids = { ...plan.ids };
    let failure: "forbidden" | "failed" | null = null;
    for (const spec of plan.create) {
      const created = await this.deps.discord.create(guildId, spec);
      if (!created.ok) {
        failure = created.reason;
        break;
      }
      ids[spec.key] = created.id;
    }
    const merged = { ...remembered, ...ids };
    const changed = Object.keys(merged).length !== Object.keys(remembered).length || Object.entries(merged).some(([k, v]) => remembered[k] !== v);
    if (changed) await this.deps.remember(guildId, merged).catch((error: unknown) => log.warn("onboarding roles not remembered", { error }));
    if (failure) {
      log.warn(failure === "forbidden" ? "onboarding: the bot lacks Manage Roles" : "onboarding role not created", { guild: guildId });
      return { ok: false, reason: failure };
    }
    return { ok: true, ids };
  }
}

// ─── Giving them ──────────────────────────────────────────────────────

export type ApplyOutcome =
  | { kind: "changed"; added: string[]; removed: string[] }
  | { kind: "unchanged" }
  | { kind: "refused" }
  | { kind: "failed" };

/**
 * A planned change, one role per call (a change made meanwhile to the
 * member's other roles is never overwritten), after the role menus' check.
 */
export async function applyChange(
  change: RoleChange,
  check: (roleIds: readonly string[]) => AutoRoleCheck,
  addRole: (roleId: string) => Promise<unknown>,
  removeRole: (roleId: string) => Promise<unknown>,
): Promise<ApplyOutcome> {
  const touched = [...change.add, ...change.remove];
  if (!touched.length) return { kind: "unchanged" };
  const verdict = check(touched);
  if (!verdict.ok) {
    log.warn("onboarding role refused", { reason: verdict.reason, role: verdict.roleId });
    return verdict.reason === "unknown_guild" ? { kind: "failed" } : { kind: "refused" };
  }
  const added: string[] = [];
  const removed: string[] = [];
  try {
    for (const id of change.add) {
      await addRole(id);
      added.push(id);
    }
    for (const id of change.remove) {
      await removeRole(id);
      removed.push(id);
    }
  } catch (error) {
    const forbidden = classifyError(error) === "forbidden" && (error as { code?: unknown }).code !== RESTJSONErrorCodes.UnknownMember;
    log.warn(forbidden ? "onboarding role forbidden" : "onboarding role change failed", { error: errorLabel(error) });
    if (added.length || removed.length) return { kind: "changed", added, removed };
    return forbidden ? { kind: "refused" } : { kind: "failed" };
  }
  return { kind: "changed", added, removed };
}
