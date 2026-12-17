import { streakOf } from "@/lib/bot/weekly";

/**
 * Activity levels, pure: the one place the XP and the level curve are
 * defined. XP is per Discord user, every server together; servers turn
 * the levels (roles, level-up posts) on in their settings. Chat messages
 * earn nothing; XP comes from:
 *
 * - daily games (MLBBdle classic, MLBBdle skill, quiz), one result per game
 *   and day whatever the server: 10 XP each; +5 for an MLBBdle found in 3 guesses or fewer;
 *   +2 per right quiz answer;
 * - esports predictions: 15 XP per right winner, +10 for the exact score;
 * - `/lfg`: 20 XP per post that players joined (a joiner with daily games
 *   or predictions of their own), 2 posts per day at most;
 * - weekly challenge: 25 XP per entry, +75 for the week's win.
 *
 * Going from level L to L + 1 costs 75 + 15 × L XP. Roles come at the
 * milestones only.
 */

export const XP = {
  play: 10,
  quickSolve: 5,
  quickSolveGuesses: 3,
  quizRight: 2,
  prediction: 15,
  exactScore: 10,
  lfg: 20,
  lfgPerDay: 2,
  challengeEntry: 25,
  challengeWin: 75,
} as const;

export const MILESTONES = [5, 10, 20, 35, 50] as const;

/** Reminders go to streaks this long or longer. */
export const REMIND_STREAK = 3;

export interface Activity {
  /** Daily games played (one per game and day). */
  plays: number;
  /** MLBBdle found in `XP.quickSolveGuesses` guesses or fewer. */
  quickSolves: number;
  quizRight: number;
  predictions: number;
  exactScores: number;
  lfgGroups: number;
  challengeEntries: number;
  challengeWins: number;
}

export const NO_ACTIVITY: Activity = {
  plays: 0,
  quickSolves: 0,
  quizRight: 0,
  predictions: 0,
  exactScores: 0,
  lfgGroups: 0,
  challengeEntries: 0,
  challengeWins: 0,
};

export function xpOf(a: Activity): number {
  return (
    a.plays * XP.play +
    a.quickSolves * XP.quickSolve +
    a.quizRight * XP.quizRight +
    a.predictions * XP.prediction +
    a.exactScores * XP.exactScore +
    a.lfgGroups * XP.lfg +
    a.challengeEntries * XP.challengeEntry +
    a.challengeWins * XP.challengeWin
  );
}

/** Total XP needed to reach `level`. */
export function xpForLevel(level: number): number {
  return 75 * level + (15 * level * (level - 1)) / 2;
}

export interface LevelView {
  level: number;
  xp: number;
  /** XP at which the current level started, and the next one starts. */
  levelXp: number;
  nextXp: number;
  /** The highest milestone reached, 0 before the first. */
  milestone: number;
}

export function levelOf(xp: number): LevelView {
  let level = 0;
  while (xpForLevel(level + 1) <= xp && level < 1000) level++;
  return { level, xp, levelXp: xpForLevel(level), nextXp: xpForLevel(level + 1), milestone: milestoneOf(level) };
}

export function milestoneOf(level: number): number {
  return MILESTONES.reduce<number>((best, m) => (level >= m ? m : best), 0);
}

/** The current run of days played, ending today or yesterday (today may not be played yet). */
export function currentStreak(days: Iterable<string>, today: string): { days: number; playedToday: boolean } {
  const played = new Set(days);
  return { days: streakOf(played, today), playedToday: played.has(today) };
}

/** A streak worth a reminder: long enough, and today not played yet. */
export function needsReminder(days: Iterable<string>, today: string): number | null {
  const s = currentStreak(days, today);
  return !s.playedToday && s.days >= REMIND_STREAK ? s.days : null;
}
