/** No dependency: the beginner path's progress, read in the browser. */

export const BEGINNER_STEPS = ["roles", "heroes", "items", "map", "spells"] as const;
export type BeginnerStep = (typeof BEGINNER_STEPS)[number];

/** Progress kept in the browser only: the steps ticked, in path order. */
export const PROGRESS_KEY = "mlbbdex:beginner-path";

export function readProgress(raw: string | null): BeginnerStep[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return BEGINNER_STEPS.filter((s) => parsed.includes(s));
  } catch {
    return [];
  }
}

/** The first step not ticked, or null once all are. */
export const nextStep = (done: readonly BeginnerStep[]): BeginnerStep | null => BEGINNER_STEPS.find((s) => !done.includes(s)) ?? null;

/** The ticked steps with `step` set or cleared, in path order. */
export function toggleStep(done: readonly BeginnerStep[], step: BeginnerStep, on: boolean): BeginnerStep[] {
  return BEGINNER_STEPS.filter((s) => (s === step ? on : done.includes(s)));
}

/* Browser side, read through `useSyncExternalStore`. */

const EVENT = "mlbb:beginner-path";
const EMPTY: readonly BeginnerStep[] = Object.freeze([]);
let cache: { raw: string | null; list: readonly BeginnerStep[] } = { raw: null, list: EMPTY };

function readRaw(): string | null {
  try {
    return localStorage.getItem(PROGRESS_KEY);
  } catch {
    return null;
  }
}

export function progressSnapshot(): readonly BeginnerStep[] {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, list: raw ? readProgress(raw) : EMPTY };
  return cache.list;
}

export const progressServerSnapshot = (): readonly BeginnerStep[] => EMPTY;

export function subscribeToProgress(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveProgress(list: readonly BeginnerStep[]) {
  try {
    if (list.length) localStorage.setItem(PROGRESS_KEY, JSON.stringify(list));
    else localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // Storage refused (private browsing): the ticks are not kept.
  }
  window.dispatchEvent(new Event(EVENT));
}
