import type { Tournament } from "@/lib/esports";
import { ANNOUNCED_SERIES, liveMatches, type LiveMatch } from "@/lib/esports-live/plan";

/**
 * Esports predictions in the bot's main server, as pure decisions: which
 * matches to open, when a prediction is locked, the points, the leaderboard
 * and when to post a match day's leaderboard. No database and no network
 * here (see `store.ts`): everything is tested with plain values.
 *
 * Points only, for fun: nothing is staked, nothing is won but a role.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A match is opened to predictions this long before its start… */
export const OPEN_AHEAD_MS = 24 * HOUR;
/** …and not when it starts in less than this (not worth a post). */
export const OPEN_MIN_LEAD_MS = 10 * MINUTE;
/** A posted match the tracker never finished after this is called off: no points. */
export const VOID_AFTER_MS = 3 * 24 * HOUR;
/** A match day's leaderboard is not posted for a day older than this (a first start mid-tournament). */
export const DAY_BOARD_MAX_AGE_MS = 2 * 24 * HOUR;

/** One point for the winner, two more for the exact series score. */
export const POINTS = { winner: 1, exact: 2 } as const;

/** The days of the leaderboards and posts: the official server's time. */
export const TIME_ZONE = "Europe/Paris";

export type Side = 1 | 2;

export interface Choice {
  pick: Side;
  /** The exact series score, team A first, when predicted. */
  scoreA: number | null;
  scoreB: number | null;
}

export interface Result {
  winner: Side;
  scoreA: number | null;
  scoreB: number | null;
}

// ─────────────────────────────────────────────────────────────
// Matches to open
// ─────────────────────────────────────────────────────────────

export interface Candidate {
  key: string;
  teamA: string;
  teamB: string;
  startsAt: Date;
  bestOf: number;
  stage: string | null;
  round: string | null;
}

const startOf = (m: LiveMatch) => (m.date && m.date.length > 10 ? Date.parse(m.date) : NaN);

/**
 * Length of a series, guessed from the tracker (which does not give it):
 * the finished series of the same round, then of the same stage, tell how
 * many wins it takes; else a grand final is a best of seven, a Swiss or
 * group stage a best of three, any other bracket a best of five.
 */
export function bestOfGuess(match: LiveMatch, all: LiveMatch[]): number {
  const wins = (list: LiveMatch[]) => Math.max(0, ...list.flatMap((m) => (m.winner && m.score ? [Math.max(...m.score)] : [])));
  const sameRound = all.filter((m) => m.stage === match.stage && m.round === match.round);
  const sameStage = all.filter((m) => m.stage === match.stage);
  const known = wins(sameRound) || (match.kind === "grandFinal" ? 0 : wins(sameStage));
  if (known > 0 && known <= 4) return known * 2 - 1;
  if (match.kind === "grandFinal") return 7;
  if (/swiss|group|league|regular/i.test(`${match.stage ?? ""} ${match.round ?? ""}`)) return 3;
  return 5;
}

/**
 * The matches of a tournament to open now: an international event's series
 * whose two teams and start time are known, not finished, starting within
 * the next day but not in the next few minutes.
 */
export function candidates(t: Pick<Tournament, "series" | "stages">, now: Date): Candidate[] {
  if (!ANNOUNCED_SERIES.includes(t.series)) return [];
  const all = liveMatches(t);
  const time = now.getTime();
  return all.flatMap((m) => {
    const start = startOf(m);
    if (!m.teams[0] || !m.teams[1] || m.winner || Number.isNaN(start)) return [];
    if (start - time < OPEN_MIN_LEAD_MS || start - time > OPEN_AHEAD_MS) return [];
    return [
      {
        key: m.key.slice(0, 300),
        teamA: m.teams[0].slice(0, 100),
        teamB: m.teams[1].slice(0, 100),
        startsAt: new Date(start),
        bestOf: bestOfGuess(m, all),
        stage: m.stage?.slice(0, 120) ?? null,
        round: m.round?.slice(0, 120) ?? null,
      },
    ];
  });
}

/**
 * The result of a match as the tracker has it, the score turned to the
 * stored order of the teams; null while it is not over.
 */
export function resultOf(stored: { key: string; teamA: string; teamB: string }, matches: LiveMatch[]): Result | null {
  const m = matches.find((x) => x.key === stored.key);
  if (!m?.winner) return null;
  const swapped = m.teams[0] === stored.teamB && m.teams[1] === stored.teamA && stored.teamA !== stored.teamB;
  const winner = (swapped ? 3 - m.winner : m.winner) as Side;
  const score = m.score ? (swapped ? [m.score[1], m.score[0]] : m.score) : null;
  return { winner, scoreA: score?.[0] ?? null, scoreB: score?.[1] ?? null };
}

// ─────────────────────────────────────────────────────────────
// Predictions
// ─────────────────────────────────────────────────────────────

/** Locked from the match's start, or once its post was closed or its result known. */
export function isLocked(match: { startsAt: Date; lockedAt: Date | null; winner: number | null; void: boolean }, now: Date): boolean {
  return Boolean(match.lockedAt || match.winner || match.void) || now.getTime() >= match.startsAt.getTime();
}

/** Every series score of a best of `bestOf`, team A first: 2-0, 2-1, 1-2, 0-2 for a best of three. */
export function seriesScores(bestOf: number): [number, number][] {
  const wins = Math.ceil(bestOf / 2);
  const out: [number, number][] = [];
  for (let l = 0; l < wins; l++) out.push([wins, l]);
  for (let l = wins - 1; l >= 0; l--) out.push([l, wins]);
  return out;
}

/** A prediction as sent by the bot, checked: an exact score must be one the series allows and agree with the pick. */
export function validChoice(choice: Choice, bestOf: number): boolean {
  if (choice.pick !== 1 && choice.pick !== 2) return false;
  if (choice.scoreA === null && choice.scoreB === null) return true;
  if (choice.scoreA === null || choice.scoreB === null) return false;
  const allowed = seriesScores(bestOf).some(([a, b]) => a === choice.scoreA && b === choice.scoreB);
  return allowed && (choice.scoreA > choice.scoreB ? 1 : 2) === choice.pick;
}

/** Points of one prediction: one for the winner, two more for the exact score. */
export function score(choice: Choice, result: Result): { points: number; correct: boolean; exact: boolean } {
  const correct = choice.pick === result.winner;
  const exact =
    correct && choice.scoreA !== null && choice.scoreB !== null && choice.scoreA === result.scoreA && choice.scoreB === result.scoreB;
  return { points: (correct ? POINTS.winner : 0) + (exact ? POINTS.exact : 0), correct, exact };
}

/** How the members split between the two teams, in whole percents that add up to 100. */
export function shares(picks: Side[]): { total: number; a: number; b: number; percentA: number; percentB: number } {
  const a = picks.filter((p) => p === 1).length;
  const b = picks.length - a;
  const percentA = picks.length ? Math.round((a / picks.length) * 100) : 0;
  return { total: picks.length, a, b, percentA, percentB: picks.length ? 100 - percentA : 0 };
}

// ─────────────────────────────────────────────────────────────
// Leaderboard
// ─────────────────────────────────────────────────────────────

export interface ScoredPrediction extends Choice {
  discordUserId: string;
  discordUserName: string;
  /** For the latest name. */
  updatedAt: Date;
  result: Result | null;
}

export interface Standing {
  rank: number;
  discordUserId: string;
  discordUserName: string;
  points: number;
  correct: number;
  exact: number;
  /** Predictions on finished matches. */
  played: number;
}

/**
 * The predictors of a tournament, best first: points, then exact scores,
 * then right winners. Equals share a rank (1, 2, 2, 4); their order is by
 * Discord id, stable from one call to the next. Only finished matches count.
 */
export function rankPredictors(predictions: ScoredPrediction[]): Standing[] {
  const byUser = new Map<string, Omit<Standing, "rank"> & { at: number }>();
  for (const p of predictions) {
    if (!p.result) continue;
    const s = score(p, p.result);
    const u = byUser.get(p.discordUserId) ?? { discordUserId: p.discordUserId, discordUserName: p.discordUserName, points: 0, correct: 0, exact: 0, played: 0, at: 0 };
    u.points += s.points;
    u.correct += s.correct ? 1 : 0;
    u.exact += s.exact ? 1 : 0;
    u.played += 1;
    if (p.updatedAt.getTime() >= u.at) {
      u.at = p.updatedAt.getTime();
      u.discordUserName = p.discordUserName;
    }
    byUser.set(p.discordUserId, u);
  }
  const compare = (a: Omit<Standing, "rank">, b: Omit<Standing, "rank">) => b.points - a.points || b.exact - a.exact || b.correct - a.correct;
  const list = [...byUser.values()].map((u) => ({ discordUserId: u.discordUserId, discordUserName: u.discordUserName, points: u.points, correct: u.correct, exact: u.exact, played: u.played }));
  list.sort((a, b) => compare(a, b) || (a.discordUserId < b.discordUserId ? -1 : 1));
  const out: Standing[] = [];
  for (const [i, u] of list.entries()) {
    const previous = out[i - 1];
    out.push({ ...u, rank: previous && compare(previous, u) === 0 ? previous.rank : i + 1 });
  }
  return out;
}

/** The same leaderboard among `keep` only (a server's own predictors), ranked again. */
export function rerank(standings: Standing[], keep: ReadonlySet<string>): Standing[] {
  const out: Standing[] = [];
  for (const s of standings) {
    if (!keep.has(s.discordUserId)) continue;
    const previous = out[out.length - 1];
    const tied = previous && previous.points === s.points && previous.exact === s.exact && previous.correct === s.correct;
    out.push({ ...s, rank: tied ? previous.rank : out.length + 1 });
  }
  return out;
}

/** The tournament's Oracle: every predictor sharing the first place, with at least one point. */
export function oracles(standings: Standing[]): Standing[] {
  return standings.filter((s) => s.rank === 1 && s.points > 0);
}

// ─────────────────────────────────────────────────────────────
// Match days
// ─────────────────────────────────────────────────────────────

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** The official server's day (YYYY-MM-DD) of an instant. */
export function localDay(date: Date): string {
  return dayFormat.format(date);
}

export interface StoredMatch {
  startsAt: Date;
  posted: boolean;
  resolved: boolean;
}

/**
 * The match days whose leaderboard is due: days with a posted match, every
 * posted match of that day settled, and no match of that day left
 * unfinished in the tracker (a later series whose teams are not known yet
 * still counts). Not a day already done, nor one older than two days, nor
 * the tournament's last day once it has its champion: the Oracle post shows
 * that leaderboard.
 */
export function dueDays(stored: StoredMatch[], tracker: LiveMatch[], champion: boolean, done: Set<string>, now: Date): string[] {
  const posted = stored.filter((m) => m.posted);
  const days = [...new Set(posted.map((m) => localDay(m.startsAt)))].sort();
  const last = days[days.length - 1];
  return days.filter((day) => {
    if (done.has(day)) return false;
    if (champion && day === last) return false;
    const ofDay = posted.filter((m) => localDay(m.startsAt) === day);
    if (ofDay.some((m) => !m.resolved)) return false;
    const latest = Math.max(...ofDay.map((m) => m.startsAt.getTime()));
    if (now.getTime() - latest > DAY_BOARD_MAX_AGE_MS) return false;
    return !tracker.some((m) => {
      const start = startOf(m);
      return !m.winner && !Number.isNaN(start) && localDay(new Date(start)) === day;
    });
  });
}
