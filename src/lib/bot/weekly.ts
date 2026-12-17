import { shiftDay } from "@/lib/quiz";
import type { DailyGame } from "./kinds";

/**
 * The week's champions of the daily games in the bot's main server, pure:
 * the rows come from `DailyResult` (the games its members played through
 * the bot, by Discord id), the points and the ranking are tested here.
 *
 * Points, per game played (one result per game and day):
 * - MLBBdle, either mode: 10 for a hero found at the first guess, one less
 *   per extra guess, 3 at least;
 * - quiz: 2 per right answer, 1 at least for playing.
 * Equal points: more days played first, then Discord id (stable).
 */

export const WEEKLY_SIZE = 10;

export interface WeeklyRow {
  discordUserId: string;
  discordUserName: string;
  day: string;
  game: DailyGame | string;
  score: number;
}

export interface WeeklyEntry {
  rank: number;
  discordUserId: string;
  discordUserName: string;
  points: number;
  /** Days with at least one game played, in the week. */
  days: number;
  /** Games played in the week. */
  plays: number;
  /** Consecutive days played, ending on the week's last day or the one before. */
  streak: number;
}

/** Points of one result. */
export function weeklyPoints(game: string, score: number): number {
  if (game === "quiz") return Math.max(1, 2 * score);
  return Math.max(3, 11 - Math.max(1, score));
}

/** The seven days (UTC, like the games' days) of the week starting on `monday`. */
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
}

/**
 * The run of consecutive days ending on `lastDay`, or on the day before when
 * `lastDay` was not played (the week's Sunday may still be young for some).
 */
export function streakOf(played: Set<string>, lastDay: string): number {
  let day = played.has(lastDay) ? lastDay : shiftDay(lastDay, -1);
  let streak = 0;
  while (played.has(day)) {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}

/**
 * The week's ranking. `rows`: the week's results and, for the streaks,
 * earlier ones (only the week's count for the points).
 */
export function rankWeek(rows: WeeklyRow[], monday: string, size = WEEKLY_SIZE): WeeklyEntry[] {
  const days = new Set(weekDays(monday));
  const sunday = shiftDay(monday, 6);
  const byUser = new Map<string, { name: string; latest: string; points: number; plays: number; days: Set<string>; all: Set<string> }>();
  for (const r of rows) {
    if (r.day > sunday) continue;
    const u = byUser.get(r.discordUserId) ?? { name: r.discordUserName, latest: "", points: 0, plays: 0, days: new Set<string>(), all: new Set<string>() };
    u.all.add(r.day);
    if (days.has(r.day)) {
      u.points += weeklyPoints(r.game, r.score);
      u.plays += 1;
      u.days.add(r.day);
      if (r.day >= u.latest) {
        u.latest = r.day;
        u.name = r.discordUserName;
      }
    }
    byUser.set(r.discordUserId, u);
  }
  const list = [...byUser]
    .filter(([, u]) => u.plays > 0)
    .map(([id, u]) => ({ discordUserId: id, discordUserName: u.name, points: u.points, days: u.days.size, plays: u.plays, streak: streakOf(u.all, sunday) }));
  const compare = (a: (typeof list)[number], b: (typeof list)[number]) => b.points - a.points || b.days - a.days;
  list.sort((a, b) => compare(a, b) || (a.discordUserId < b.discordUserId ? -1 : 1));
  const out: WeeklyEntry[] = [];
  for (const [i, e] of list.slice(0, size).entries()) {
    const previous = out[i - 1];
    out.push({ ...e, rank: previous && compare(previous, e) === 0 ? previous.rank : i + 1 });
  }
  return out;
}
