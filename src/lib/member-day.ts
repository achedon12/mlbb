import { readDailyStats } from "./daily-game-storage";
import { DAILY_GAMES, GAME_KEY, type DailyGameId } from "./daily-games";
import { readStats as readDleStats } from "./mlbbdle-storage";
import { currentStreak, type StatsQuiz } from "./quiz";
import { readStats as readQuizStats } from "./quiz-storage";

/**
 * Where a player stands today on the daily games: which ones are done, the
 * longest running streak and the best one. Read from what the games keep in
 * the browser (MLBBdle and the quiz also come back from the account sync):
 * nothing new is stored. `dayState` is pure, for the tests.
 */
export type DailyGame = "mlbbdle" | "quiz" | DailyGameId;

/** The two long-standing games first, then the newer ones. */
export const DAILY_ORDER: DailyGame[] = ["mlbbdle", "quiz", ...DAILY_GAMES];
/** `nav.<key>` of each game's name. */
export const DAILY_NAV_KEY: Record<DailyGame, string> = { mlbbdle: "mlbbdle", quiz: "quiz", ...GAME_KEY };

export interface DayStats {
  quiz: StatsQuiz;
  /** MLBBdle, classic then skill. */
  dle: StatsQuiz[];
  others: Record<DailyGameId, StatsQuiz>;
}

export interface DayState {
  played: Set<DailyGame>;
  /** MLBBdle modes solved today, out of two. */
  dle: number;
  streak: number;
  best: number;
}

export function dayState(stats: DayStats, day: string): DayState {
  const all = [stats.quiz, ...stats.dle, ...DAILY_GAMES.map((id) => stats.others[id])];
  const dle = stats.dle.filter((s) => s.dernier === day).length;
  const played = new Set<DailyGame>(DAILY_GAMES.filter((id) => stats.others[id].dernier === day));
  if (stats.quiz.dernier === day) played.add("quiz");
  if (dle === stats.dle.length) played.add("mlbbdle");
  return {
    played,
    dle,
    streak: Math.max(0, ...all.map((s) => currentStreak(s, day))),
    best: Math.max(0, ...all.map((s) => s.meilleure)),
  };
}

/** The games not finished today, in `DAILY_ORDER`. */
export const leftToday = (state: DayState): DailyGame[] => DAILY_ORDER.filter((g) => !state.played.has(g));

/** Browser only. */
export function readDayStats(): DayStats {
  return {
    quiz: readQuizStats(),
    dle: [readDleStats("classic"), readDleStats("skill")],
    others: Object.fromEntries(DAILY_GAMES.map((id) => [id, readDailyStats(id)])) as Record<DailyGameId, StatsQuiz>,
  };
}
