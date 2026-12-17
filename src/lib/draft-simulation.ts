import { assignLanes, type Gap, type MeasuresRank, type TypeDamage } from "./composition";
import { LANES, type DraftHero } from "./draft";
import type { MeasuredRank } from "./measured-ranks";
import type { Lane, HeroRatings, Tier } from "./types";

/**
 * Draft simulation. The state is only the list of choices made: undo drops them, sharing writes
 * them into the address. Pure module with no data import, so it runs in the browser.
 */

export interface RuleSource {
  site: "Fandom" | "Liquipedia";
  page: string;
  url: string;
}

/** A rule without a source does not enter the table. */
export const SOURCES = {
  /** Draft from Epic; 3, 4 or 5 bans per team in Epic, Legend, Mythic. */
  ranked: { site: "Fandom", page: "Ranked", url: "https://mobilelegends.fandom.com/wiki/Ranked" },
  /** 6, 8, 10 bans by highest rank; two rounds of simultaneous bans, duplicates allowed. */
  patch1866: { site: "Liquipedia", page: "Patch 1.8.66", url: "https://liquipedia.net/mobilelegends/Patch_1.8.66" },
  /** Pick order 1-2-2-2-2-1, empty ban or random pick on timeout, 10 bans in MPL. */
  draftPick: { site: "Fandom", page: "Draft Pick", url: "https://mobilelegends.fandom.com/wiki/Draft_Pick" },
  /** 25 s to ban, 30 s to pick, per player. */
  timers: { site: "Fandom", page: "Patch Notes 1.5.52", url: "https://mobilelegends.fandom.com/wiki/Patch_Notes_1.5.52" },
  /** Custom draft: the left team bans first. */
  firstBan: { site: "Fandom", page: "Patch Notes 1.2.02", url: "https://mobilelegends.fandom.com/wiki/Patch_Notes_1.2.02" },
  /** Custom draft: bans are taken in turns. */
  alternatingBans: {
    site: "Fandom",
    page: "Patch Notes 1.2.26",
    url: "https://mobilelegends.fandom.com/wiki/Patch_Notes_1.2.26",
  },
  /** Tournament draft input form: 5 bans per team by default. */
  draftGenerator: {
    site: "Liquipedia",
    page: "Form:Draft Generator",
    url: "https://liquipedia.net/mobilelegends/Form:Draft_Generator",
  },
} as const satisfies Record<string, RuleSource>;

export type SourceKey = keyof typeof SOURCES;

export type Side = "blue" | "red";
export const SIDES: readonly Side[] = ["blue", "red"];
export const opponentOf = (side: Side): Side => (side === "blue" ? "red" : "blue");

export type DraftAction = "ban" | "pick";
export type DraftFormat = "ranked" | "tournament";
export const DRAFT_FORMATS: readonly DraftFormat[] = ["ranked", "tournament"];

/** Side held by the player; "both": the player runs the whole draft. */
export type Control = Side | "both";
export const CONTROLS: readonly Control[] = ["blue", "red", "both"];

export type TimerSetting = "off" | "30" | "game";
export const TIMER_SETTINGS: readonly TimerSetting[] = ["off", "30", "game"];

export const DRAFT_RANKS = ["epic", "legend", "mythic", "honor", "glory"] as const;
export type DraftRank = (typeof DRAFT_RANKS)[number];
export const isDraftRank = (rank: string): rank is DraftRank => (DRAFT_RANKS as readonly string[]).includes(rank);

/** Patch 1.8.66 counts 6, 8 and 10 bans for both teams together; Honor and Glory are Mythic tiers. */
export const RANKED_BANS: Record<DraftRank, number> = { epic: 3, legend: 4, mythic: 5, honor: 5, glory: 5 };

export const TOURNAMENT_BANS = 5;

export const GAME_TIMERS: Record<DraftAction, number> = { ban: 25, pick: 30 };
export const FIXED_TIMER = 30;

export function turnTimer(setting: TimerSetting, action: DraftAction): number | null {
  if (setting === "off") return null;
  return setting === "30" ? FIXED_TIMER : GAME_TIMERS[action];
}

export interface Step {
  side: Side | "both";
  action: DraftAction;
  count: number;
}

/** Pick order, the same in both formats (Draft Pick): blue 1, red 2, blue 2, red 2, blue 2, red 1. */
const PICK_ORDER: Step[] = [
  { side: "blue", action: "pick", count: 1 },
  { side: "red", action: "pick", count: 2 },
  { side: "blue", action: "pick", count: 2 },
  { side: "red", action: "pick", count: 2 },
  { side: "blue", action: "pick", count: 2 },
  { side: "red", action: "pick", count: 1 },
];

export function rankForFormat(format: DraftFormat, rank: MeasuredRank): MeasuredRank {
  return format === "ranked" && !isDraftRank(rank) ? "mythic" : rank;
}

export function bansPerSide(format: DraftFormat, rank: MeasuredRank): number {
  if (format === "tournament") return TOURNAMENT_BANS;
  return RANKED_BANS[isDraftRank(rank) ? rank : "mythic"];
}

/**
 * Ranked bans are simultaneous: the game runs two rounds, but the sources do not say how many
 * bans fall in each, so they are grouped in one step rather than invent a split.
 */
export function sequence(format: DraftFormat, rank: MeasuredRank): Step[] {
  const n = bansPerSide(format, rank);
  const bans: Step[] =
    format === "ranked"
      ? [{ side: "both", action: "ban", count: n }]
      : Array.from({ length: 2 * n }, (_, i) => ({ side: i % 2 === 0 ? "blue" : "red", action: "ban", count: 1 }));
  return [...bans, ...PICK_ORDER];
}

export interface Turn {
  index: number;
  step: number;
  side: Side;
  action: DraftAction;
  /** Ban of a step where both sides ban without seeing each other. */
  simultaneous: boolean;
  number: number;
}

/** A simultaneous step gives the blue bans then the red ones: each ignores the other. */
export function expandTurns(steps: Step[]): Turn[] {
  const out: Turn[] = [];
  const count: Record<Side, Record<DraftAction, number>> = { blue: { ban: 0, pick: 0 }, red: { ban: 0, pick: 0 } };
  steps.forEach((s, step) => {
    const sides: Side[] = s.side === "both" ? ["blue", "red"] : [s.side];
    for (const side of sides) {
      for (let k = 0; k < s.count; k++) {
        count[side][s.action] += 1;
        out.push({
          index: out.length,
          step,
          side,
          action: s.action,
          simultaneous: s.side === "both",
          number: count[side][s.action],
        });
      }
    }
  });
  return out;
}

export type Choice = string | null;

export interface DraftState {
  current: Turn | null;
  bans: Record<Side, Choice[]>;
  picks: Record<Side, string[]>;
}

export function draftState(turns: Turn[], choices: Choice[]): DraftState {
  const bans: Record<Side, Choice[]> = { blue: [], red: [] };
  const picks: Record<Side, string[]> = { blue: [], red: [] };
  choices.forEach((c, i) => {
    const turn = turns[i];
    if (!turn) return;
    if (turn.action === "ban") bans[turn.side].push(c);
    else if (c) picks[turn.side].push(c);
  });
  return { current: turns[choices.length] ?? null, bans, picks };
}

/** During simultaneous bans a side may ban the same hero as the other (Patch 1.8.66). */
export function unavailableHeroes(turns: Turn[], choices: Choice[], turn: Turn): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < Math.min(turn.index, choices.length); i++) {
    const c = choices[i];
    const t = turns[i];
    if (!c || !t) continue;
    const blind = t.action === "ban" && turn.simultaneous && t.simultaneous && t.step === turn.step && t.side !== turn.side;
    if (!blind) out.add(c);
  }
  return out;
}

export function play(turns: Turn[], choices: Choice[], slug: Choice, known: Set<string>): Choice[] | null {
  const turn = turns[choices.length];
  if (!turn) return null;
  if (slug === null) return turn.action === "ban" ? [...choices, null] : null;
  if (!known.has(slug) || unavailableHeroes(turns, choices, turn).has(slug)) return null;
  return [...choices, slug];
}

export function replay(turns: Turn[], entries: Choice[], known: Set<string>): Choice[] {
  let choices: Choice[] = [];
  for (const e of entries) {
    const next = play(turns, choices, e, known);
    if (!next) break;
    choices = next;
  }
  return choices;
}

export function playedBy(settings: Pick<Settings, "bot" | "control">, turn: Turn): "player" | "bot" {
  if (!settings.bot || settings.control === "both") return "player";
  return turn.side === settings.control ? "player" : "bot";
}

/** Also drops the bot moves that followed, or the bot would replay at once. */
export function undo(turns: Turn[], choices: Choice[], isHuman: (turn: Turn) => boolean): Choice[] {
  for (let i = choices.length - 1; i >= 0; i--) if (isHuman(turns[i])) return choices.slice(0, i);
  return choices;
}

export interface Settings {
  format: DraftFormat;
  rank: MeasuredRank;
  control: Control;
  bot: boolean;
  timer: TimerSetting;
  /** Bot seed: same seed, same choices. */
  seed: number;
}

export const DEFAULT_SETTINGS: Settings = {
  format: "ranked",
  rank: "mythic",
  control: "blue",
  bot: true,
  timer: "off",
  seed: 1,
};

export const SIMULATOR_MODE = "simulator";

export const SIMULATOR_PARAMS = ["mode", "format", "rank", "side", "bot", "timer", "seed", "draft"] as const;

/** Slugs only hold letters, digits and hyphens. */
const EMPTY_BAN = "_";
const MAX_SEED = 2 ** 31;

const oneOf = <T extends string>(values: readonly T[], read: string | null, fallback: T): T =>
  values.find((v) => v === read) ?? fallback;

export function readSimulation(
  search: string,
  known: Set<string>,
  ranks: readonly MeasuredRank[],
): { settings: Settings; choices: Choice[] } | null {
  const p = new URLSearchParams(search);
  if (p.get("mode") !== SIMULATOR_MODE) return null;
  const format = oneOf(DRAFT_FORMATS, p.get("format"), DEFAULT_SETTINGS.format);
  const rank = rankForFormat(format, oneOf(ranks, p.get("rank"), DEFAULT_SETTINGS.rank));
  const seed = Number(p.get("seed"));
  const settings: Settings = {
    format,
    rank,
    control: oneOf(CONTROLS, p.get("side"), DEFAULT_SETTINGS.control),
    bot: p.get("bot") !== "0",
    timer: oneOf(TIMER_SETTINGS, p.get("timer"), DEFAULT_SETTINGS.timer),
    seed: Number.isInteger(seed) && seed > 0 && seed < MAX_SEED ? seed : DEFAULT_SETTINGS.seed,
  };
  const entries = (p.get("draft") ?? "")
    .split(",")
    .filter(Boolean)
    .map((s) => (s === EMPTY_BAN ? null : s));
  return { settings, choices: replay(expandTurns(sequence(format, rank)), entries, known) };
}

/** Defaults are left out; commas stay readable instead of %2C. */
export function writeSimulation(search: string, settings: Settings, choices: Choice[]): string {
  const p = new URLSearchParams(search);
  for (const key of SIMULATOR_PARAMS) p.delete(key);
  p.set("mode", SIMULATOR_MODE);
  p.set("format", settings.format);
  p.set("rank", settings.rank);
  p.set("side", settings.control);
  if (!settings.bot) p.set("bot", "0");
  if (settings.timer !== "off") p.set("timer", settings.timer);
  p.set("seed", String(settings.seed));
  const draft = choices.map((c) => (c === null ? EMPTY_BAN : encodeURIComponent(c))).join(",");
  return [p.toString(), draft ? `draft=${draft}` : ""].filter(Boolean).join("&");
}

export function writeAssistant(search: string): string {
  const p = new URLSearchParams(search);
  for (const key of SIMULATOR_PARAMS) p.delete(key);
  return p.toString();
}

/** mulberry32. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per-turn sequence: replaying a turn after an undo gives the same choice. */
const turnRandom = (seed: number, index: number) => seededRandom(seed ^ Math.imul(index + 1, 0x9e3779b1));

export interface SimulationHero extends DraftHero {
  damage: TypeDamage | null;
  notes: HeroRatings;
}

export interface MetaEntry {
  slug: string;
  tier: Tier;
  banRate: number;
  winRate: number;
}

export interface BotContext {
  catalog: DraftHero[];
  measures: MeasuresRank | null;
  meta: MetaEntry[];
  seed: number;
}

export type BotReason =
  | { type: "meta"; tier: Tier; banRate: number }
  | { type: "strength"; winRate: number }
  | { type: "counter"; targets: string[]; points: number | null }
  | { type: "duo"; partners: string[]; points: number | null }
  | { type: "lane" }
  | { type: "fallback" }
  | { type: "skipped" }
  | { type: "random" };

export interface Candidate {
  slug: string;
  score: number;
  reason: BotReason;
  lane: Lane | null;
}

/**
 * Counters and duos count in measured win-rate points; the hero's own win rate only breaks ties.
 * Capped noise varies drafts without overturning a clear choice.
 */
const BOT_WEIGHTS = { strength: 0.5, relation: 1, synergy: 0.5, noise: 0.3 };

const round1 = (v: number) => Math.round(v * 10) / 10;
const gapFor = (list: Gap[] | undefined, slug: string) => list?.find(([s]) => s === slug)?.[1] ?? null;

export function rankBans(turns: Turn[], choices: Choice[], turn: Turn, ctx: BotContext, limit = 3): Candidate[] {
  const excluded = unavailableHeroes(turns, choices, turn);
  const known = new Set(ctx.catalog.map((h) => h.slug));
  const meta = ctx.meta.filter((e) => known.has(e.slug) && !excluded.has(e.slug));
  if (meta.length > 0) {
    return meta
      .slice(0, limit)
      .map((e, i) => ({ slug: e.slug, score: -i, reason: { type: "meta", tier: e.tier, banRate: e.banRate }, lane: null }));
  }
  const rate = (h: DraftHero) => ctx.measures?.stats[h.slug]?.[0] ?? h.win;
  return ctx.catalog
    .filter((h) => !excluded.has(h.slug) && rate(h) !== null)
    .sort((a, b) => rate(b)! - rate(a)!)
    .slice(0, limit)
    .map((h) => ({ slug: h.slug, score: rate(h)!, reason: { type: "strength", winRate: rate(h)! }, lane: null }));
}

/** Only heroes adding a lane are kept; measurements first, wiki relations fill the gaps. */
export function rankPicks(
  turns: Turn[],
  choices: Choice[],
  turn: Turn,
  ctx: BotContext,
  { limit = 3, noise }: { limit?: number; noise?: () => number } = {},
): Candidate[] {
  const state = draftState(turns, choices);
  const allies = state.picks[turn.side];
  const enemies = state.picks[opponentOf(turn.side)];
  const excluded = unavailableHeroes(turns, choices, turn);
  const bySlug = new Map(ctx.catalog.map((h) => [h.slug, h]));
  const team = allies.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
  const filledBefore = LANES.length - assignLanes(team).missing.length;
  const m = ctx.measures;

  const scored = ctx.catalog
    .filter((h) => !excluded.has(h.slug))
    .map((h) => {
      const assignment = assignLanes([...team, h]);
      const fillsLane = LANES.length - assignment.missing.length > filledBefore;
      const lane = LANES.find((l) => assignment.lanes[l] === h.slug) ?? null;

      let counter = 0;
      let suffered = 0;
      let counterMeasured: number | null = null;
      const targets: string[] = [];
      for (const e of enemies) {
        const enemy = bySlug.get(e);
        // Two readings of one matchup; whatever is measured is averaged.
        const enemyLoses = m ? gapFor(m.weak[e], h.slug) : null;
        const heroLoses = m ? gapFor(m.weak[h.slug], e) : null;
        const reads = [enemyLoses === null ? null : -enemyLoses, heroLoses].filter((v): v is number => v !== null);
        if (reads.length > 0) {
          const v = reads.reduce((a, b) => a + b, 0) / reads.length;
          if (v > 0) {
            counter += v;
            counterMeasured = (counterMeasured ?? 0) + v;
            targets.push(e);
          } else suffered += v;
        } else if (h.strongAgainst.includes(e) || enemy?.weakAgainst.includes(h.slug)) {
          counter += BOT_WEIGHTS.relation;
          targets.push(e);
        } else if (h.weakAgainst.includes(e) || enemy?.strongAgainst.includes(h.slug)) {
          suffered -= BOT_WEIGHTS.relation;
        }
      }

      let duo = 0;
      let duoMeasured: number | null = null;
      const partners: string[] = [];
      for (const a of allies) {
        const gains = [m ? gapFor(m.teammates[h.slug], a) : null, m ? gapFor(m.teammates[a], h.slug) : null].filter(
          (v): v is number => v !== null && v > 0,
        );
        if (gains.length > 0) {
          duo += Math.max(...gains);
          duoMeasured = (duoMeasured ?? 0) + Math.max(...gains);
          partners.push(a);
        } else if (h.synergies.includes(a) || bySlug.get(a)?.synergies.includes(h.slug)) {
          duo += BOT_WEIGHTS.synergy;
          partners.push(a);
        }
      }

      const winRate = m?.stats[h.slug]?.[0] ?? h.win;
      const strength = winRate === null ? 0 : (winRate - 50) * BOT_WEIGHTS.strength;
      const score = counter + suffered + duo + strength + (noise ? noise() * BOT_WEIGHTS.noise : 0);

      let reason: BotReason;
      if (counter > 0 && counter >= duo) {
        reason = { type: "counter", targets, points: counterMeasured === null ? null : round1(counterMeasured) };
      } else if (duo > 0) reason = { type: "duo", partners, points: duoMeasured === null ? null : round1(duoMeasured) };
      else if (winRate !== null && winRate >= 50) reason = { type: "strength", winRate };
      else reason = lane ? { type: "lane" } : { type: "fallback" };

      return { fillsLane, candidate: { slug: h.slug, score, reason, lane } satisfies Candidate };
    });

  const useful = scored.some((e) => e.fillsLane) ? scored.filter((e) => e.fillsLane) : scored;
  return useful
    .map((e) => e.candidate)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export interface BotMove {
  slug: Choice;
  reason: BotReason;
  lane: Lane | null;
}

/** Bans are drawn among the top three: a bot always banning the same heroes teaches nothing. */
export function botMove(turns: Turn[], choices: Choice[], ctx: BotContext): BotMove | null {
  const turn = turns[choices.length];
  if (!turn) return null;
  const random = turnRandom(ctx.seed, turn.index);
  if (turn.action === "ban") {
    const candidates = rankBans(turns, choices, turn, ctx);
    if (candidates.length === 0) return { slug: null, reason: { type: "skipped" }, lane: null };
    const r = random();
    const i = Math.min(candidates.length - 1, r < 0.6 ? 0 : r < 0.85 ? 1 : 2);
    return { slug: candidates[i].slug, reason: candidates[i].reason, lane: null };
  }
  const [best] = rankPicks(turns, choices, turn, ctx, { limit: 1, noise: random });
  return best ? { slug: best.slug, reason: best.reason, lane: best.lane } : null;
}

/** On timeout a ban stays empty and a pick is random (the game favours the player's mains, unknown here). */
export function timeoutMove(turns: Turn[], choices: Choice[], catalog: DraftHero[], seed: number): BotMove | null {
  const turn = turns[choices.length];
  if (!turn) return null;
  if (turn.action === "ban") return { slug: null, reason: { type: "skipped" }, lane: null };
  const excluded = unavailableHeroes(turns, choices, turn);
  const bySlug = new Map(catalog.map((h) => [h.slug, h]));
  const team = draftState(turns, choices).picks[turn.side].flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
  const missingBefore = assignLanes(team).missing.length;
  const free = catalog.filter((h) => !excluded.has(h.slug));
  const useful = free.filter((h) => assignLanes([...team, h]).missing.length < missingBefore);
  const pool = useful.length > 0 ? useful : free;
  if (pool.length === 0) return null;
  const h = pool[Math.floor(turnRandom(seed, turn.index)() * pool.length)];
  const lane = LANES.find((l) => assignLanes([...team, h]).lanes[l] === h.slug) ?? null;
  return { slug: h.slug, reason: { type: "random" }, lane };
}

export function pickLanes(slugs: string[], catalog: Pick<DraftHero, "slug" | "lanes">[]): Map<string, Lane> {
  const bySlug = new Map(catalog.map((h) => [h.slug, h]));
  const { lanes } = assignLanes(slugs.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : [])));
  return new Map(LANES.flatMap((l) => (lanes[l] ? [[lanes[l]!, l] as const] : [])));
}

export interface Matchup {
  blue: string;
  red: string;
  /** Edge of the blue hero, in points; negative when red has it. */
  points: number;
}

export function matchupsBetween(blue: string[], red: string[], measures: MeasuresRank): Matchup[] {
  const out: Matchup[] = [];
  for (const b of blue) {
    for (const r of red) {
      const blueLoses = gapFor(measures.weak[b], r);
      const redLoses = gapFor(measures.weak[r], b);
      const reads = [blueLoses, redLoses === null ? null : -redLoses].filter((v): v is number => v !== null);
      if (reads.length > 0) out.push({ blue: b, red: r, points: round1(reads.reduce((x, y) => x + y, 0) / reads.length) });
    }
  }
  return out.sort((x, y) => Math.abs(y.points) - Math.abs(x.points));
}
