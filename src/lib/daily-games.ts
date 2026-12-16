import type { Lane } from "./types";

/**
 * What the newer daily games (Pick & Ban, Draft Spy, Exact Gold) share. Their
 * puzzles are drawn ahead of time by `scripts/daily-games.mjs` and frozen in
 * `src/data/daily-games/<id>.json`: a data sync in the middle of the day can no
 * longer change the puzzle being played. One puzzle a day, by UTC date, the
 * same for everyone and in every language (slugs and keys only).
 */
export const DAILY_GAMES = ["pick-ban", "draft-spy", "exact-gold"] as const;
export type DailyGameId = (typeof DAILY_GAMES)[number];

/** First day of these games: puzzle numbers count from it. */
export const GAMES_EPOCH = "2026-12-16";

export const isDailyGame = (id: string): id is DailyGameId => (DAILY_GAMES as readonly string[]).includes(id);

/** Number of a day's puzzle, from 1. */
export const gameNumber = (day: string) =>
  Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${GAMES_EPOCH}T00:00:00Z`)) / 86_400_000) + 1;

/** A played day, as kept in the browser (stats use `saveMatch`, like the quiz). `state` belongs to the game. */
export interface SavedGame<S> {
  day: string;
  state: S;
  done: boolean;
}

/** Practice puzzles of each game, numbered from 1 (`PRACTICE` in the script). */
export const PRACTICE_PUZZLES = 60;

/** A practice number different from the ones just played. */
export function drawPractice(recent: number[], random = Math.random): number {
  const left = Array.from({ length: PRACTICE_PUZZLES }, (_, i) => i + 1).filter((n) => !recent.includes(n));
  return left[Math.floor(random() * left.length)] ?? 1;
}

/** `nav.<key>` and `pages.<key>` of each game. */
export const GAME_KEY = { "pick-ban": "pickBan", "draft-spy": "draftSpy", "exact-gold": "exactGold" } as const satisfies Record<DailyGameId, string>;

// -- Pick & Ban -------------------------------------------------------------------

export interface PickBanPuzzle {
  /** Rows. */
  lanes: Lane[];
  /** Columns, as `<field>.<key>` (`region.abyss`, `since.2021`). */
  criteria: string[];
  bans: string[];
  /** Accepted heroes of each of the nine cells, row by row, bans left out. */
  answers: string[][];
  /** One full grid, shown at the end. */
  solution: string[];
}

/** The hero played in each cell, right or wrong; null when still open, "" when given up. */
export type PickBanGrid = (string | null)[];
export const EMPTY_GRID: PickBanGrid = Array(9).fill(null);

export const pickBanRight = (p: PickBanPuzzle, grid: PickBanGrid, cell: number) => p.answers[cell].includes(grid[cell] ?? "");
export const pickBanScore = (p: PickBanPuzzle, grid: PickBanGrid) => grid.filter((_, i) => pickBanRight(p, grid, i)).length;
export const pickBanRows = (p: PickBanPuzzle, grid: PickBanGrid) =>
  [0, 3, 6].map((row) => [0, 1, 2].map((c) => (pickBanRight(p, grid, row + c) ? "🟩" : "🟥")).join(""));

// -- Draft Spy --------------------------------------------------------------------

export type SpyClue =
  | { kind: "count"; trait: string; n: number }
  | { kind: "is"; lane: number; trait: string }
  | { kind: "same"; field: string; lanes: [number, number] }
  | { kind: "before"; lanes: [number, number] };

export interface DraftSpyPuzzle {
  lanes: Lane[];
  /** Three suspects per lane. */
  suspects: string[][];
  clues: SpyClue[];
  answer: string[];
}

export const SPY_ATTEMPTS = 3;
export const spyRight = (p: DraftSpyPuzzle, team: string[]) => team.filter((slug, i) => slug === p.answer[i]).length;
export const spyRows = (p: DraftSpyPuzzle, attempts: string[][]) =>
  attempts.map((team) => team.map((slug, i) => (slug === p.answer[i] ? "🟩" : "🟥")).join(""));

// -- Exact Gold -------------------------------------------------------------------

export interface ExactGoldPuzzle {
  theme: "all" | "Attack" | "Magic" | "Defense";
  budget: number;
  items: { slug: string; price: number }[];
  answer: string[];
}

export const GOLD_ATTEMPTS = 4;
export const GOLD_PICKS = 3;
/** Gold over the budget (positive) or short of it (negative); 0 is the answer. */
export const goldGap = (p: ExactGoldPuzzle, picks: string[]) =>
  picks.reduce((n, slug) => n + (p.items.find((o) => o.slug === slug)?.price ?? 0), 0) - p.budget;
export const goldRow = (p: ExactGoldPuzzle, attempts: string[][]) =>
  attempts
    .map((a) => goldGap(p, a))
    .map((gap) => (gap === 0 ? "🟩" : gap > 0 ? "🔺" : "🔻"))
    .join("");
