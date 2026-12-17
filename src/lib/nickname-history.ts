import { STYLES, type Style } from "@/lib/nicknames";

/**
 * The nicknames a visitor copied lately, kept in the browser so that coming
 * back to the page (to rename later, on another account, after a refusal)
 * finds them again without an account. Nothing leaves the device; the
 * privacy page lists the key.
 *
 * The list logic is pure and tested as is; the storage access is guarded:
 * with storage blocked or full, the page works for the visit and forgets.
 */
export const HISTORY_KEY = "mlbb_pseudos";
/** Kept short: a handful of rows above the styles, not an archive. */
export const HISTORY_MAX = 5;
/** Longest nickname kept, in UTF-16 units: the input's cap, styled and decorated, fits well within. */
const TEXT_MAX = 200;

export interface RecentNickname {
  /** The nickname exactly as copied (styled and decorated). */
  text: string;
  style: Style;
  /** When it was copied, in milliseconds. */
  at: number;
}

/** A stored list read back; anything malformed is dropped, never trusted. */
export function parseHistory(raw: string | null): RecentNickname[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const list: RecentNickname[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { text, style, at } = item as Partial<RecentNickname>;
    if (typeof text !== "string" || text.trim() === "" || text.length > TEXT_MAX) continue;
    if (!STYLES.includes(style as Style)) continue;
    if (typeof at !== "number" || !Number.isFinite(at)) continue;
    if (list.some((x) => x.text === text)) continue;
    list.push({ text, style: style as Style, at });
    if (list.length === HISTORY_MAX) break;
  }
  return list;
}

/** The list with `entry` first: an older copy of the same nickname moves up rather than doubling. */
export function addToHistory(list: readonly RecentNickname[], entry: RecentNickname): RecentNickname[] {
  return [entry, ...list.filter((x) => x.text !== entry.text)].slice(0, HISTORY_MAX);
}

/* ------------------------------------------------------------------------ */
/* Browser side, read through `useSyncExternalStore`.                       */

const EVENT = "mlbb:pseudos";
const EMPTY: readonly RecentNickname[] = Object.freeze([]);
let cache: { raw: string | null; list: readonly RecentNickname[] } = { raw: null, list: EMPTY };

function readRaw(): string | null {
  try {
    return localStorage.getItem(HISTORY_KEY);
  } catch {
    return null;
  }
}

/** The stored list; the same reference while the storage is unchanged, as React requires. */
export function historySnapshot(): readonly RecentNickname[] {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, list: raw ? parseHistory(raw) : EMPTY };
  return cache.list;
}

/** No list is known outside the browser. */
export const historyServerSnapshot = (): readonly RecentNickname[] => EMPTY;

export function subscribeToHistory(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function write(list: readonly RecentNickname[]) {
  try {
    if (list.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    else localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* storage full or denied: the copy worked, only the memory is lost */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function rememberNickname(text: string, style: Style) {
  write(addToHistory(historySnapshot(), { text, style, at: Date.now() }));
}

export function clearHistory() {
  write([]);
}
