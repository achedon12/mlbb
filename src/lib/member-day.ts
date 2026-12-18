import { readDailyRun, readDailyStats, writeDailyRun } from "./daily-game-storage";
import { DAILY_GAMES, GAME_KEY, type DailyGameId } from "./daily-games";
import { readStats as readDleStats } from "./mlbbdle-storage";
import { shiftDay, type StatsQuiz } from "./quiz";
import { readStats as readQuizStats } from "./quiz-storage";

/**
 * Where a player stands today on the daily games: which ones are done, and
 * the daily streak, which goes on as long as any of them is finished each day.
 */
export type DailyGame = "mlbbdle" | "quiz" | DailyGameId;

/** The two long-standing games first, then the newer ones. */
export const DAILY_ORDER: DailyGame[] = ["mlbbdle", "quiz", ...DAILY_GAMES];
/** `nav.<key>` of each game's name. */
export const DAILY_NAV_KEY: Record<DailyGame, string> = { mlbbdle: "mlbbdle", quiz: "quiz", ...GAME_KEY };

/** A run of days in a row: `serie` days ending on `dernier`. */
export type Run = Pick<StatsQuiz, "serie" | "meilleure" | "dernier">;
export const RUN_EMPTY: Run = { serie: 0, meilleure: 0, dernier: null };

export interface DayStats {
  quiz: StatsQuiz;
  /** MLBBdle, classic then skill. */
  dle: StatsQuiz[];
  others: Record<DailyGameId, StatsQuiz>;
  /**
   * The all-games run as last seen: each game only remembers its own current run, so a day bridged by another
   * game would otherwise be forgotten once that game's run breaks.
   */
  any: Run;
}

export interface DayState {
  played: Set<DailyGame>;
  /** MLBBdle modes solved today, out of two. */
  dle: number;
  streak: number;
  best: number;
}

const runsOf = (stats: DayStats): Run[] => [stats.quiz, ...stats.dle, ...DAILY_GAMES.map((id) => stats.others[id]), stats.any];

/** The all-games run still alive on `day` (it may end yesterday), from the union of every game's run. */
export function dailyRun(stats: DayStats, day: string): Run {
  const runs = runsOf(stats);
  const spans = runs.filter((r) => r.dernier && r.serie > 0).map((r) => [shiftDay(r.dernier!, 1 - r.serie), r.dernier!] as const);
  const covered = (d: string) => spans.some(([from, to]) => d >= from && d <= to);
  const best = Math.max(0, ...runs.map((r) => r.meilleure));
  const end = covered(day) ? day : covered(shiftDay(day, -1)) ? shiftDay(day, -1) : null;
  if (!end) return { serie: 0, meilleure: best, dernier: stats.any.dernier };
  let serie = 0;
  // Bounded by the days the spans hold, whatever their overlaps.
  const limit = spans.reduce((n, [from, to]) => n + Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1, 0);
  while (serie < limit && covered(shiftDay(end, -serie))) serie += 1;
  return { serie, meilleure: Math.max(best, serie), dernier: end };
}

export function dayState(stats: DayStats, day: string): DayState {
  const dle = stats.dle.filter((s) => s.dernier === day).length;
  const played = new Set<DailyGame>(DAILY_GAMES.filter((id) => stats.others[id].dernier === day));
  if (stats.quiz.dernier === day) played.add("quiz");
  if (dle === stats.dle.length) played.add("mlbbdle");
  const run = dailyRun(stats, day);
  return { played, dle, streak: run.serie, best: run.meilleure };
}

/** The games not finished today, in `DAILY_ORDER`. */
export const leftToday = (state: DayState): DailyGame[] => DAILY_ORDER.filter((g) => !state.played.has(g));

/** Browser only. */
export function readDayStats(): DayStats {
  return {
    quiz: readQuizStats(),
    dle: [readDleStats("classic"), readDleStats("skill")],
    others: Object.fromEntries(DAILY_GAMES.map((id) => [id, readDailyStats(id)])) as Record<DailyGameId, StatsQuiz>,
    any: readDailyRun(),
  };
}

/** Browser only: the day's state, with the all-games run kept on the way so it outlives each game's own. */
export function readDay(day: string): DayState {
  const stats = readDayStats();
  const run = dailyRun(stats, day);
  const kept = stats.any;
  if (run.serie > 0 && (run.serie !== kept.serie || run.dernier !== kept.dernier || run.meilleure !== kept.meilleure)) writeDailyRun(run);
  return dayState(stats, day);
}

/** "MLBBDex 18/12 · 3/5 🔥12", a line per game, the link: no spoiler, only what was done. */
export function summaryText({ date, state, names, url }: { date: string; state: DayState; names: Record<DailyGame, string>; url: string }): string {
  const mark = (g: DailyGame) => (state.played.has(g) ? "✅" : g === "mlbbdle" && state.dle > 0 ? "🟨" : "⬜");
  return [
    `MLBBDex ${date} · ${state.played.size}/${DAILY_ORDER.length}${state.streak > 0 ? ` 🔥${state.streak}` : ""}`,
    ...DAILY_ORDER.map((g) => `${mark(g)} ${names[g]}${g === "mlbbdle" && state.dle > 0 && !state.played.has(g) ? ` ${state.dle}/2` : ""}`),
    url,
  ].join("\n");
}
