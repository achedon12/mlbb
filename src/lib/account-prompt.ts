/**
 * Shows only at an earned moment, to a signed-out visitor, once per visit, not for two months after closing,
 * never once followed.
 */

export const PROMPT_MOMENTS = ["mlbbdle", "quiz", "favourite"] as const;
export type PromptMoment = (typeof PROMPT_MOMENTS)[number];

const KEY = "mlbbdex:account-prompt";
const SESSION_KEY = "mlbbdex:account-prompt-session";
export const DISMISS_MS = 60 * 86_400_000;
/** The third solve is where a habit starts. */
export const MLBBDLE_SOLVES = 3;
export const QUIZ_STREAK = 2;

export interface PromptMemory {
  dismissedUntil?: number;
  followed?: boolean;
}

export function momentEarned(moment: PromptMoment, o: { solves?: number; streak?: number }): boolean {
  if (moment === "mlbbdle") return (o.solves ?? 0) >= MLBBDLE_SOLVES;
  if (moment === "quiz") return (o.streak ?? 0) >= QUIZ_STREAK;
  return true;
}

export function promptAllowed(c: {
  status: string;
  memory: PromptMemory | null;
  shownThisVisit: boolean | null;
  now: number;
}): boolean {
  if (c.status !== "signedOut") return false;
  if (!c.memory || c.shownThisVisit === null || c.shownThisVisit) return false;
  if (c.memory.followed) return false;
  if (c.memory.dismissedUntil !== undefined && c.now < c.memory.dismissedUntil) return false;
  return true;
}

export function readPromptMemory(): PromptMemory | null {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as unknown) : {};
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const m = v as Record<string, unknown>;
    return {
      ...(typeof m.dismissedUntil === "number" ? { dismissedUntil: m.dismissedUntil } : {}),
      ...(m.followed === true ? { followed: true } : {}),
    };
  } catch {
    return null;
  }
}

function writePromptMemory(m: PromptMemory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* nothing to remember with */
  }
}

export function readShownThisVisit(): boolean | null {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return null;
  }
}

export function markShownThisVisit() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* refused: `promptAllowed` already said no */
  }
}

export function rememberDismissed(now = Date.now()) {
  writePromptMemory({ ...(readPromptMemory() ?? {}), dismissedUntil: now + DISMISS_MS });
}

export function rememberFollowed() {
  writePromptMemory({ ...(readPromptMemory() ?? {}), followed: true });
}
