import type { DailyGameId, SavedGame } from "./daily-games";
import { STATS_EMPTY, type StatsQuiz } from "./quiz";

/**
 * Memory of the newer daily games, in the browser only: the day being played
 * and the stats. Storage may be missing (private browsing, quota): every
 * access fails silently and the game then lasts for the visit. Not part of
 * the account sync.
 */
const gameKey = (id: DailyGameId) => `daily_${id}_game`;
const statsKey = (id: DailyGameId) => `daily_${id}_stats`;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or refused: the visit goes on without memory */
  }
}

export function readDailyStats(id: DailyGameId): StatsQuiz {
  const s = read<StatsQuiz>(statsKey(id));
  return s && typeof s.joues === "number" && Array.isArray(s.distribution) ? s : STATS_EMPTY;
}

export function writeDailyStats(id: DailyGameId, stats: StatsQuiz) {
  write(statsKey(id), stats);
}

export function readDailyGame<S>(id: DailyGameId, day: string): SavedGame<S> | null {
  const g = read<SavedGame<S>>(gameKey(id));
  return g?.day === day && g.state ? g : null;
}

export function writeDailyGame<S>(id: DailyGameId, game: SavedGame<S>) {
  write(gameKey(id), game);
}

/** `key`: a day, or `practice-<n>`. */
export async function loadDailyPuzzle<P>(id: DailyGameId, key: string): Promise<P> {
  const response = await fetch(`/daily-games/${id}-${key}.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as P;
}
