import type { Lane } from "./types";

/**
 * Puzzles are frozen ahead of time by `scripts/daily-games.mjs`, so a mid-day data sync cannot change the one
 * being played.
 */
export const DAILY_GAMES = ["pick-ban", "draft-spy", "exact-gold"] as const;
export type DailyGameId = (typeof DAILY_GAMES)[number];

export const GAMES_EPOCH = "2026-12-16";

export const isDailyGame = (id: string): id is DailyGameId => (DAILY_GAMES as readonly string[]).includes(id);

export const gameNumber = (day: string) =>
  Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${GAMES_EPOCH}T00:00:00Z`)) / 86_400_000) + 1;

/** Stats use `saveMatch`, like the quiz. */
export interface SavedGame<S> {
  day: string;
  state: S;
  done: boolean;
}

/** `PRACTICE` in the script. */
export const PRACTICE_PUZZLES = 60;

export function drawPractice(recent: number[], random = Math.random): number {
  const left = Array.from({ length: PRACTICE_PUZZLES }, (_, i) => i + 1).filter((n) => !recent.includes(n));
  return left[Math.floor(random() * left.length)] ?? 1;
}

export const GAME_KEY = { "pick-ban": "pickBan", "draft-spy": "draftSpy", "exact-gold": "exactGold" } as const satisfies Record<DailyGameId, string>;

export interface PickBanPuzzle {
  lanes: Lane[];
  /** As `<field>.<key>` (`region.abyss`, `since.2021`). */
  criteria: string[];
  bans: string[];
  answers: string[][];
  solution: string[];
}

/** Null when still open, "" when given up. */
export type PickBanGrid = (string | null)[];
export const EMPTY_GRID: PickBanGrid = Array(9).fill(null);

export const pickBanRight = (p: PickBanPuzzle, grid: PickBanGrid, cell: number) => p.answers[cell].includes(grid[cell] ?? "");
export const pickBanScore = (p: PickBanPuzzle, grid: PickBanGrid) => grid.filter((_, i) => pickBanRight(p, grid, i)).length;
export const pickBanRows = (p: PickBanPuzzle, grid: PickBanGrid) =>
  [0, 3, 6].map((row) => [0, 1, 2].map((c) => (pickBanRight(p, grid, row + c) ? "🟩" : "🟥")).join(""));

export type SpyClue =
  | { kind: "count"; trait: string; n: number }
  | { kind: "is"; lane: number; trait: string }
  | { kind: "same"; field: string; lanes: [number, number] }
  | { kind: "before"; lanes: [number, number] };

export interface DraftSpyPuzzle {
  lanes: Lane[];
  suspects: string[][];
  clues: SpyClue[];
  answer: string[];
}

export const SPY_ATTEMPTS = 3;
export const spyRight = (p: DraftSpyPuzzle, team: string[]) => team.filter((slug, i) => slug === p.answer[i]).length;
export const spyRows = (p: DraftSpyPuzzle, attempts: string[][]) =>
  attempts.map((team) => team.map((slug, i) => (slug === p.answer[i] ? "🟩" : "🟥")).join(""));

export interface ExactGoldPuzzle {
  theme: "all" | "Attack" | "Magic" | "Defense";
  budget: number;
  items: { slug: string; price: number }[];
  answer: string[];
}

export const GOLD_ATTEMPTS = 5;
export const GOLD_PICKS = 3;
/** 0 is the answer. */
export const goldGap = (p: ExactGoldPuzzle, picks: string[]) =>
  picks.reduce((n, slug) => n + (p.items.find((o) => o.slug === slug)?.price ?? 0), 0) - p.budget;
/** Items of the answer among the picks: with the gap, enough to reason it out within the attempts. */
export const goldRight = (p: ExactGoldPuzzle, picks: string[]) => picks.filter((slug) => p.answer.includes(slug)).length;
/** One row per attempt: its right items, then over or under. */
export const goldRows = (p: ExactGoldPuzzle, attempts: string[][]) =>
  attempts.map((a) => {
    const right = goldRight(p, a);
    const gap = goldGap(p, a);
    return "🟩".repeat(right) + "⬛".repeat(Math.max(0, GOLD_PICKS - right)) + (gap === 0 ? "" : gap > 0 ? " 🔺" : " 🔻");
  });
