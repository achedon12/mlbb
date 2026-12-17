/**
 * The invitation waits for some interest, stays away a month once closed, never returns once followed, and shows
 * at most once per session.
 */

/** The visitor is browsing, not bouncing. */
export const PAGE_VIEWS_BEFORE_SHOWING = 2;
export const DWELL_BEFORE_SHOWING_MS = 25_000;
export const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000;

export type DiscordPopupMemory = { dismissedUntil?: number; joined?: boolean };
export type DiscordPopupSession = { views: number; shown: boolean };

export type DiscordPopupContext = {
  invite: string | null;
  pathname: string;
  notFound: boolean;
  pageViews: number;
  dwellMs: number;
  now: number;
  memory: DiscordPopupMemory;
  shownThisSession: boolean;
};

/** The bot's own pages already invite to the server. */
export function isExcludedPath(pathname: string): boolean {
  return /^(?:\/[a-z]{2,3})?\/bot(?:\/|$)/.test(pathname);
}

export function shouldShowDiscordPopup(c: DiscordPopupContext): boolean {
  if (!c.invite || c.notFound || isExcludedPath(c.pathname)) return false;
  if (c.memory.joined || c.shownThisSession) return false;
  if (c.memory.dismissedUntil !== undefined && c.now < c.memory.dismissedUntil) return false;
  return c.pageViews >= PAGE_VIEWS_BEFORE_SHOWING || c.dwellMs >= DWELL_BEFORE_SHOWING_MS;
}

const MEMORY_KEY = "mlbb_discord_popup";
const SESSION_KEY = "mlbb_discord_popup_session";

/** Null when the storage itself refuses; a corrupted value reads as nothing remembered. */
function read<T>(storage: () => Storage, key: string): Partial<T> | null {
  let raw: string | null;
  try {
    raw = storage().getItem(key);
  } catch {
    return null;
  }
  try {
    const value: unknown = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" ? (value as Partial<T>) : {};
  } catch {
    return {};
  }
}

function write(storage: () => Storage, key: string, value: unknown) {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the card has already decided not to show */
  }
}

/** Null when storage cannot be read: the card would then come back on every page, so it stays hidden. */
export function readDiscordPopupMemory(): DiscordPopupMemory | null {
  const value = read<DiscordPopupMemory>(() => localStorage, MEMORY_KEY);
  if (!value) return null;
  return {
    dismissedUntil: typeof value.dismissedUntil === "number" ? value.dismissedUntil : undefined,
    joined: value.joined === true,
  };
}

export function readDiscordPopupSession(): DiscordPopupSession | null {
  const value = read<DiscordPopupSession>(() => sessionStorage, SESSION_KEY);
  if (!value) return null;
  return { views: typeof value.views === "number" ? value.views : 0, shown: value.shown === true };
}

export function writeDiscordPopupSession(session: DiscordPopupSession) {
  write(() => sessionStorage, SESSION_KEY, session);
}

export function rememberDiscordPopupDismissed(now: number) {
  write(() => localStorage, MEMORY_KEY, { dismissedUntil: now + DISMISS_FOR_MS });
}

export function rememberDiscordPopupJoined() {
  write(() => localStorage, MEMORY_KEY, { joined: true });
}
