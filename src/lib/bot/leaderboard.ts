import { shiftDay } from "@/lib/quiz";
import type { DailyGame } from "./settings";

/** Ties share a rank (1, 2, 2, 4); equals are ordered by Discord id, stable from one call to the next. */

export const PERIODS = ["day", "week", "all"] as const;
export type Period = (typeof PERIODS)[number];

export const LEADERBOARD_SIZE = 10;

export interface ResultRow {
  discordUserId: string;
  discordUserName: string;
  day: string;
  score: number;
}

export interface Entry {
  rank: number;
  discordUserId: string;
  discordUserName: string;
  score: number;
  plays: number;
}

/** Null for all time. */
export function periodStart(period: Period, day: string): string | null {
  if (period === "day") return day;
  if (period === "week") return shiftDay(day, -6);
  return null;
}

export interface PlayerTotal {
  discordUserId: string;
  discordUserName: string;
  plays: number;
  total: number;
}

export function rank(game: DailyGame, rows: ResultRow[], size = LEADERBOARD_SIZE): Entry[] {
  const byUser = new Map<string, { name: string; latest: string; plays: number; total: number }>();
  for (const r of rows) {
    const user = byUser.get(r.discordUserId) ?? { name: r.discordUserName, latest: r.day, plays: 0, total: 0 };
    user.plays += 1;
    user.total += r.score;
    // A renamed player shows under their current name.
    if (r.day >= user.latest) {
      user.latest = r.day;
      user.name = r.discordUserName;
    }
    byUser.set(r.discordUserId, user);
  }
  return rankTotals(
    game,
    [...byUser].map(([id, u]) => ({ discordUserId: id, discordUserName: u.name, plays: u.plays, total: u.total })),
    size,
  );
}

export function rankTotals(game: DailyGame, totals: PlayerTotal[], size = LEADERBOARD_SIZE): Entry[] {
  const quiz = game === "quiz";
  const list = totals.map((u) => ({
    discordUserId: u.discordUserId,
    discordUserName: u.discordUserName,
    plays: u.plays,
    score: quiz ? u.total : Math.round((u.total / u.plays) * 10) / 10,
  }));
  const better = (a: (typeof list)[number], b: (typeof list)[number]) =>
    quiz ? b.score - a.score : b.plays - a.plays || a.score - b.score;
  list.sort((a, b) => better(a, b) || (a.discordUserId < b.discordUserId ? -1 : 1));

  const out: Entry[] = [];
  for (const [i, e] of list.slice(0, size).entries()) {
    const previous = out[i - 1];
    const tied = previous && better(previous, e) === 0;
    out.push({ ...e, rank: tied ? previous.rank : i + 1 });
  }
  return out;
}

/** More than shown, so a tie created by rounding at the last place is still decided by Discord id. */
export const LEADERBOARD_CANDIDATES = 5 * LEADERBOARD_SIZE;
