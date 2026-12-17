import { streakOf } from "@/lib/bot/weekly";

/**
 * The one place XP and the level curve are defined. XP is per Discord user across servers; chat messages earn
 * nothing.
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

export const REMIND_STREAK = 3;

export interface Activity {
  /** One per game and day. */
  plays: number;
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

export function xpForLevel(level: number): number {
  return 75 * level + (15 * level * (level - 1)) / 2;
}

export interface LevelView {
  level: number;
  xp: number;
  levelXp: number;
  nextXp: number;
  /** 0 before the first. */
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

/** Ending today or yesterday: today may not be played yet. */
export function currentStreak(days: Iterable<string>, today: string): { days: number; playedToday: boolean } {
  const played = new Set(days);
  return { days: streakOf(played, today), playedToday: played.has(today) };
}

export function needsReminder(days: Iterable<string>, today: string): number | null {
  const s = currentStreak(days, today);
  return !s.playedToday && s.days >= REMIND_STREAK ? s.days : null;
}
