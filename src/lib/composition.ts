import { LANES, ROLES, suggest, type DraftHero, type Suggestion } from "./draft";
import type { MeasuredRank } from "./measured-ranks";
import type { Lane, HeroRatings, Tier, Role } from "./types";

/** Team composition analysis. No imported data: it runs in the browser on what the page passes. */

export const SIZE_TEAM = 5;

export type TypeDamage = "physical" | "magic" | "mixed";

export interface TeamHero {
  slug: string;
  name: string;
  lanes: Lane[];
  roles: Role[];
  icon: string | null;
  synergies: string[];
  damage: TypeDamage | null;
  notes: HeroRatings;
}

export type Gap = [slug: string, points: number];

export interface Bucket {
  from: number;
  to: number | null;
}

/** Part of the file URL: bump it when a field is renamed, or cached copies (browser, service worker) break new code. */
const MEASURES_FORMAT = 2;

export function measuresUrl(rank: MeasuredRank): string {
  return `/composition/${rank}.json?v=${MEASURES_FORMAT}`;
}

/** One static file per rank, so the browser only loads the ranks viewed. */
export interface MeasuresRank {
  rank: MeasuredRank;
  stats: Record<string, [win: number, tier: Tier]>;
  buckets: Bucket[];
  duration: Record<string, number[]>;
  teammates: Record<string, Gap[]>;
  weak: Record<string, Gap[]>;
}

const average = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

export interface Assignment {
  lanes: Partial<Record<Lane, string>>;
  extra: string[];
  missing: Lane[];
}

/**
 * Fills as many lanes as possible, then keeps heroes near their main position. Exhaustive search: 5 heroes stay
 * instant.
 */
export function assignLanes(team: Pick<TeamHero, "slug" | "lanes">[]): Assignment {
  const best = { choice: [] as (Lane | null)[], filled: -1, cost: Infinity };
  const choice: (Lane | null)[] = [];
  const taken = new Set<Lane>();

  const explore = (i: number, filled: number, cost: number) => {
    if (i === team.length) {
      if (filled > best.filled || (filled === best.filled && cost < best.cost)) {
        Object.assign(best, { choice: [...choice], filled, cost });
      }
      return;
    }
    team[i].lanes.forEach((lane, rank) => {
      if (taken.has(lane)) return;
      taken.add(lane);
      choice.push(lane);
      explore(i + 1, filled + 1, cost + rank);
      taken.delete(lane);
      choice.pop();
    });
    choice.push(null);
    explore(i + 1, filled, cost);
    choice.pop();
  };
  explore(0, 0, 0);

  const lanes: Partial<Record<Lane, string>> = {};
  const extra: string[] = [];
  team.forEach((h, i) => {
    const lane = best.choice[i];
    if (lane) lanes[lane] = h.slug;
    else extra.push(h.slug);
  });
  return { lanes, extra, missing: LANES.filter((l) => !lanes[l]) };
}

export function countRoles(team: Pick<TeamHero, "roles">[]): Record<Role, number> {
  const count = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
  for (const h of team) for (const r of h.roles) count[r] += 1;
  return count;
}

export interface Damage extends Record<TypeDamage, number> {
  /** A mixed hero counts as half; null when no hero has the data. */
  physicalShare: number | null;
}

export function breakdownDamage(team: Pick<TeamHero, "damage">[]): Damage {
  const d = { physical: 0, magic: 0, mixed: 0 };
  for (const h of team) if (h.damage) d[h.damage] += 1;
  const total = d.physical + d.magic + d.mixed;
  return { ...d, physicalShare: total ? (d.physical + d.mixed / 2) / total : null };
}

export type Note = keyof HeroRatings;
export const NOTES: Note[] = ["offense", "durability", "abilityEffects", "difficulty"];

export function profileNotes(team: Pick<TeamHero, "notes">[]): Record<Note, number | null> {
  return Object.fromEntries(
    NOTES.map((n) => {
      const values = team.flatMap((h) => (h.notes[n] === null ? [] : [h.notes[n]]));
      return [n, values.length ? round(average(values), 1) : null];
    }),
  ) as Record<Note, number | null>;
}

export type ProfileDuration = "early" | "late" | "stable";

/** Same rule as on the hero page. */
export const THRESHOLD_PROFILE = 1;

export function profileDuration(rate: number[]): ProfileDuration {
  if (rate.length < 2) return "stable";
  const gap = average(rate.slice(-2)) - average(rate.slice(0, 2));
  return gap > THRESHOLD_PROFILE ? "late" : gap < -THRESHOLD_PROFILE ? "early" : "stable";
}

export interface CurveTeam {
  buckets: Bucket[];
  win: number[];
  profile: ProfileDuration;
  pic: number;
  byHero: { slug: string; profile: ProfileDuration }[];
}

export function curveTeam(slugs: string[], measures: MeasuresRank): CurveTeam | null {
  const n = measures.buckets.length;
  const measures_ = slugs.flatMap((s) => (measures.duration[s]?.length === n ? [[s, measures.duration[s]] as const] : []));
  if (n < 2 || measures_.length === 0) return null;
  const win = measures.buckets.map((_, i) => round(average(measures_.map(([, d]) => d[i]))));
  return {
    buckets: measures.buckets,
    win,
    profile: profileDuration(win),
    pic: win.indexOf(Math.max(...win)),
    byHero: measures_.map(([slug, d]) => ({ slug, profile: profileDuration(d) })),
  };
}

export interface Pair {
  a: string;
  b: string;
  /** Null for a known synergy with no measurement at this rank. */
  points: number | null;
}

/** A measurement is directed and only in one hero's top list: both directions are read, the best kept. */
export function synergiesInternal(
  team: Pick<TeamHero, "slug" | "synergies">[],
  measures: MeasuresRank,
): Pair[] {
  const gain = (hero: string, partner: string) =>
    (measures.teammates[hero] ?? []).find(([s, p]) => s === partner && p > 0)?.[1] ?? null;
  const pairs: Pair[] = [];
  team.forEach((a, i) => {
    for (const b of team.slice(i + 1)) {
      const gains = [gain(a.slug, b.slug), gain(b.slug, a.slug)].filter((g): g is number => g !== null);
      if (gains.length) pairs.push({ a: a.slug, b: b.slug, points: Math.max(...gains) });
      else if (a.synergies.includes(b.slug) || b.synergies.includes(a.slug)) {
        pairs.push({ a: a.slug, b: b.slug, points: null });
      }
    }
  });
  return pairs.sort((x, y) => (y.points ?? -Infinity) - (x.points ?? -Infinity));
}

export interface Threat {
  slug: string;
  targets: Gap[];
  total: number;
}

export const MIN_TARGETS = 2;

export function threats(slugs: string[], measures: MeasuresRank, limit = 6): Threat[] {
  const byOpponent = new Map<string, Gap[]>();
  for (const s of slugs) {
    for (const [opponent, points] of measures.weak[s] ?? []) {
      if (points >= 0 || slugs.includes(opponent)) continue;
      byOpponent.set(opponent, [...(byOpponent.get(opponent) ?? []), [s, points]]);
    }
  }
  return [...byOpponent]
    .filter(([, targets]) => targets.length >= MIN_TARGETS)
    .map(([slug, targets]) => ({
      slug,
      targets: targets.sort((x, y) => x[1] - y[1]),
      total: round(targets.reduce((t, [, p]) => t + p, 0), 1),
    }))
    .sort((x, y) => y.targets.length - x.targets.length || x.total - y.total)
    .slice(0, limit);
}

export type Alert =
  | { type: "lanes"; lanes: Lane[]; extra: string[] }
  | { type: "tank" }
  | { type: "damage"; dominant: "physical" | "magic" }
  | { type: "control" | "fragile" | "hard"; value: number };

/** Around the most extreme tenth of random teams: an alert flags a real imbalance. */
export const THRESHOLDS = {
  control: 3.5,
  resistance: 4,
  difficulty: 6,
  /** Share of one damage type the opponent can cheaply protect against. */
  damage: 0.8,
};

export const MIN_ALERTS = 3;

export function alerts(team: TeamHero[], assignment: Assignment): Alert[] {
  const output: Alert[] = [];
  if (team.length === SIZE_TEAM && assignment.missing.length) {
    output.push({ type: "lanes", lanes: assignment.missing, extra: assignment.extra });
  }
  if (team.length < MIN_ALERTS) return output;

  if (!team.some((h) => h.roles.includes("Tank"))) output.push({ type: "tank" });
  const damage = breakdownDamage(team);
  const filled = damage.physical + damage.magic + damage.mixed;
  if (filled >= MIN_ALERTS && damage.physicalShare !== null) {
    if (damage.physicalShare >= THRESHOLDS.damage) output.push({ type: "damage", dominant: "physical" });
    else if (damage.physicalShare <= 1 - THRESHOLDS.damage) output.push({ type: "damage", dominant: "magic" });
  }
  const notes = profileNotes(team);
  if (notes.abilityEffects !== null && notes.abilityEffects < THRESHOLDS.control) {
    output.push({ type: "control", value: notes.abilityEffects });
  }
  if (notes.durability !== null && notes.durability < THRESHOLDS.resistance) {
    output.push({ type: "fragile", value: notes.durability });
  }
  if (notes.difficulty !== null && notes.difficulty >= THRESHOLDS.difficulty) {
    output.push({ type: "hard", value: notes.difficulty });
  }
  return output;
}

export function suggestionsTeam({
  catalog,
  slugs,
  lanes,
  measures,
  limit = 3,
  locale,
}: {
  catalog: TeamHero[];
  slugs: string[];
  lanes: Lane[];
  measures: MeasuresRank | null;
  limit?: number;
  locale?: string;
}): { lane: Lane; picks: Suggestion[] }[] {
  if (lanes.length === 0) return [];
  const candidates: DraftHero[] = catalog.map((h) => ({
    ...h,
    win: measures?.stats[h.slug]?.[0] ?? null,
    strongAgainst: [],
    weakAgainst: [],
    synergies: [...new Set([...h.synergies, ...(measures?.teammates[h.slug] ?? []).map(([s]) => s)])],
  }));
  return lanes.map((lane) => ({ lane, picks: suggest({ candidates, lane, enemies: [], allies: slugs, limit, locale }) }));
}

export interface Analysis {
  team: TeamHero[];
  assignment: Assignment;
  roles: Record<Role, number>;
  damage: Damage;
  notes: Record<Note, number | null>;
  alerts: Alert[];
  /** Everything below depends on the rank: null or empty while its measurements are missing. */
  win: number | null;
  curve: CurveTeam | null;
  synergies: Pair[];
  threats: Threat[];
  suggestions: { lane: Lane; picks: Suggestion[] }[];
}

export function analyzeTeam({
  catalog,
  slugs,
  measures,
  locale,
}: {
  catalog: TeamHero[];
  slugs: string[];
  measures: MeasuresRank | null;
  locale?: string;
}): Analysis {
  const bySlug = new Map(catalog.map((h) => [h.slug, h]));
  const team = slugs.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
  const presents = team.map((h) => h.slug);
  const assignment = assignLanes(team);
  const rate = measures ? presents.flatMap((s) => (measures.stats[s] ? [measures.stats[s][0]] : [])) : [];

  return {
    team,
    assignment,
    roles: countRoles(team),
    damage: breakdownDamage(team),
    notes: profileNotes(team),
    alerts: alerts(team, assignment),
    win: rate.length ? round(average(rate), 1) : null,
    curve: measures ? curveTeam(presents, measures) : null,
    synergies: measures ? synergiesInternal(team, measures) : [],
    threats: measures ? threats(presents, measures) : [],
    suggestions:
      team.length < SIZE_TEAM
        ? suggestionsTeam({ catalog, slugs: presents, lanes: assignment.missing, measures, locale })
        : [],
  };
}

export function readSettings(
  search: string,
  known: Set<string>,
  ranks: readonly MeasuredRank[],
): { slugs: string[]; rank: MeasuredRank | null } {
  const params = new URLSearchParams(search);
  const slugs = [
    ...new Set(
      (params.get("h") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => known.has(s)),
    ),
  ].slice(0, SIZE_TEAM);
  return { slugs, rank: ranks.find((r) => r === params.get("rang")) ?? null };
}

/** Slugs have no reserved characters, so the comma stays readable; the default rank is omitted. */
export function writeSettings(search: string, slugs: string[], rank: MeasuredRank): string {
  const params = new URLSearchParams(search);
  params.delete("h");
  params.delete("rang");
  if (rank !== "all") params.set("rang", rank);
  return [slugs.length ? `h=${slugs.join(",")}` : "", params.toString()].filter(Boolean).join("&");
}
