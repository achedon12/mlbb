import type { DailyGameId, SavedGame } from "./daily-games";
import type { Run } from "./member-day";
import { STATS_EMPTY, type StatsQuiz } from "./quiz";

/** Browser only, not part of the account sync. Storage may be missing: every access fails silently. */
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

const RUN_KEY = "daily_any_streak";

export function readDailyRun(): Run {
  const r = read<Run>(RUN_KEY);
  return r && typeof r.serie === "number" && typeof r.meilleure === "number" && (r.dernier === null || /^\d{4}-\d{2}-\d{2}$/.test(String(r.dernier)))
    ? r
    : { serie: 0, meilleure: 0, dernier: null };
}

export function writeDailyRun(run: Run) {
  write(RUN_KEY, run);
}

/** `key`: a day, or `practice-<n>`. */
export async function loadDailyPuzzle<P>(id: DailyGameId, key: string): Promise<P> {
  const response = await fetch(`/daily-games/${id}-${key}.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as P;
}
