/**
 * Matomo measures cookieless until the visitor accepts (`requireCookieConsent`). The choice is kept in
 * `localStorage` and asked again after six months (CNIL); Matomo's consent cookie gets the same lifetime.
 */
import { analyticsEnabled, trackEvent, type Command, pushCommands } from "@/lib/analytics";

export type ConsentChoice = "granted" | "denied";
export type ConsentRecord = { choice: ConsentChoice; at: number };

export const CONSENT_LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;
export const CONSENT_LIFETIME_HOURS = CONSENT_LIFETIME_MS / (60 * 60 * 1000);
/** 393 days, within the 13 months allowed. */
export const VISITOR_COOKIE_SECONDS = 393 * 24 * 60 * 60;

export const CONSENT_KEY = "mlbb_consent";
export const MATOMO_CONSENT_COOKIE = "mtm_cookie_consent";

/** Null when absent, corrupted, older than six months, or dated in the future (a clock set wrong). */
export function parseConsent(raw: string | null, now: number): ConsentRecord | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const { choice, at } = value as Partial<ConsentRecord>;
  if (choice !== "granted" && choice !== "denied") return null;
  if (typeof at !== "number" || !Number.isFinite(at)) return null;
  if (at > now + 24 * 60 * 60 * 1000 || now - at >= CONSENT_LIFETIME_MS) return null;
  return { choice, at };
}

export function choiceCommands(choice: ConsentChoice): Command[] {
  return choice === "granted"
    ? [["rememberCookieConsentGiven", CONSENT_LIFETIME_HOURS]]
    : [["forgetCookieConsentGiven"]];
}

/** The stored choice is the reference: Matomo's cookie is withdrawn or restored to match it. */
export function reconcileCommands(record: ConsentRecord | null, hasMatomoCookie: boolean, now: number): Command[] {
  if (record?.choice === "granted") {
    if (hasMatomoCookie) return [];
    const hours = Math.max(1, Math.ceil((record.at + CONSENT_LIFETIME_MS - now) / (60 * 60 * 1000)));
    return [["rememberCookieConsentGiven", hours]];
  }
  return hasMatomoCookie ? [["forgetCookieConsentGiven"]] : [];
}

type State = {
  record: ConsentRecord | null;
  open: boolean;
};

const HIDDEN: State = { record: { choice: "denied", at: 0 }, open: false };
let state: State | null = null;
const listeners = new Set<() => void>();

function readStored(now: number): ConsentRecord | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY), now);
  } catch {
    return null;
  }
}

function writeStored(record: ConsentRecord) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    /* storage blocked: the choice holds for this page only */
  }
}

function hasMatomoCookie(): boolean {
  return document.cookie.split(";").some((c) => c.trim().startsWith(`${MATOMO_CONSENT_COOKIE}=`));
}

function setState(next: State) {
  state = next;
  for (const l of listeners) l();
}

export function getConsentState(): State {
  state ??= { record: readStored(Date.now()), open: false };
  return state;
}

export function reconcileConsent() {
  if (!analyticsEnabled) return;
  pushCommands(...reconcileCommands(getConsentState().record, hasMatomoCookie(), Date.now()));
}

export function getServerConsentState(): State {
  return HIDDEN;
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== CONSENT_KEY) return;
    setState({ record: parseConsent(e.newValue, Date.now()), open: state?.open ?? false });
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function chooseConsent(choice: ConsentChoice) {
  const previous = getConsentState().record?.choice;
  const record = { choice, at: Date.now() };
  writeStored(record);
  pushCommands(...choiceCommands(choice));
  // Counted cookieless either way.
  trackEvent("Consent", choice === "granted" ? "Accept" : previous === "granted" ? "Withdraw" : "Refuse");
  setState({ record, open: false });
}

export function reopenConsent() {
  setState({ ...getConsentState(), open: true });
}

export function closeConsent() {
  setState({ ...getConsentState(), open: false });
}

export function resetConsentState() {
  state = null;
}
