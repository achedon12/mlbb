import { createHash } from "node:crypto";

/**
 * Errors grouped by kind for the admin's Errors page: the fingerprint, the sample kept, the write throttle. No
 * database here; `errors-server.ts` stores what this shapes.
 */

export const ERROR_SOURCES = ["server", "browser", "bot"] as const;
export type ErrorSource = (typeof ERROR_SOURCES)[number];

export const MESSAGE_MAX = 500;
export const SAMPLE_MAX = 4096;
/**
 * Browser reports are hostile input (public route, rotating addresses): every text is cut to these lengths
 * before any pattern runs on it, so no regular expression ever sees more than a few hundred characters at once.
 */
export const TEXT_MAX = 1_000;
export const STACK_MAX = 4_000;
export const LINE_MAX = 300;
const FRAMES_MAX = 50;
/** A group is written at most once in this window; the occurrences in between join the next write. */
export const WRITE_WINDOW_MS = 30_000;
export const ERROR_RETENTION_DAYS = 30;

/** What one error becomes before it is stored. */
export interface ErrorEntry {
  source: ErrorSource;
  fingerprint: string;
  message: string;
  sample: Record<string, unknown>;
}

/**
 * Masks what changes from one occurrence of the same error to the next: query strings, ids, hashes, numbers
 * (line and column included). What remains says what went wrong, not to whom.
 */
export function normalise(text: string): string {
  return text
    .slice(0, TEXT_MAX)
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, "$1")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "<id>")
    .replace(/(?<![0-9a-z])(?=[0-9a-z]*\d)[0-9a-z]{8,}(?![0-9a-z])/gi, "<id>")
    .replace(/\d+/g, "<n>")
    .replace(/\s+/g, " ")
    .trim();
}

/** A frame of V8 (`at f (file:1:2)`) or of Firefox and Safari (`f@file:1:2`), tested on a trimmed, capped line. */
const V8_FRAME = /^at\s\S/;
/** A location at the end of a line: `:12` or `:12:34`, an optional `)` after. */
const LOCATION = /:\d{1,7}(?::\d{1,7})?\)?$/;
const isFrame = (line: string) => V8_FRAME.test(line) || (!/\s/.test(line) && line.indexOf("@") >= 0 && LOCATION.test(line));
/** Frames that say nothing about where the site's code failed; one without a file and line neither. */
const FOREIGN = /node:internal|node_modules|\(native\)|<anonymous>|webpack-internal:\/\/\/\(rsc\)\/\.\/node_modules|\[native code\]/;

/** The first frame of the site's own code, else the first frame at all; null without a stack. */
export function firstFrame(stack: unknown): string | null {
  if (typeof stack !== "string") return null;
  const frames = stack
    .slice(0, STACK_MAX)
    .split("\n", FRAMES_MAX)
    .map((line) => line.trim().slice(0, LINE_MAX))
    .filter(isFrame);
  return frames.find((line) => LOCATION.test(line) && !FOREIGN.test(line)) ?? frames[0] ?? null;
}

export function fingerprint(source: ErrorSource, message: string, stack: unknown): string {
  const frame = firstFrame(stack);
  return createHash("sha256")
    .update([source, normalise(message), frame ? normalise(frame) : ""].join("\n"))
    .digest("hex");
}

// -- Sample ------------------------------------------------------------------

/** Same masking as the bot's log: a library error can quote a header. */
const SECRET_KEY = /token|secret|password|authorization|signature|cookie|webhook|session/i;
const DISCORD_TOKEN = /[A-Za-z0-9_-]{23,28}\.[A-Za-z0-9_-]{6,7}\.[A-Za-z0-9_-]{27,40}/g;
const WEBHOOK_URL = /https:\/\/(?:[a-z]+\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\S+/gi;
/** A query string parameter: a short key (no `?&=` in it), then its value; the key is checked apart. */
const PARAM = /([?&])([^?&=\s]{1,40})=([^?&\s"')]*)/g;
const SECRET_PARAM_KEY = /token|secret|key|password|signature|auth|sig/i;
const STACK_LINES = 15;

/** Cut first, so a huge value costs nothing; a little past the kept length, so a secret is not left half-masked. */
const scrub = (text: string, keep = TEXT_MAX) =>
  text
    .slice(0, keep + 200)
    .replace(WEBHOOK_URL, "[redacted]")
    .replace(DISCORD_TOKEN, "[redacted]")
    .replace(PARAM, (all, mark: string, key: string) => (SECRET_PARAM_KEY.test(key) ? `${mark}${key}=[redacted]` : all))
    .slice(0, keep);

function copy(value: unknown, strings: number, depth = 0): unknown {
  if (typeof value === "string") return scrub(value, strings);
  if (value == null || typeof value === "number" || typeof value === "boolean") return value;
  if (depth > 3) return "[deep]";
  if (Array.isArray(value)) return value.slice(0, 10).map((v) => copy(v, strings, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value).slice(0, 30)) out[key] = SECRET_KEY.test(key) ? "[redacted]" : copy(v, strings, depth + 1);
    return out;
  }
  return String(value).slice(0, strings);
}

/** The context kept with a group: secrets masked, the stack cut to its first lines, at most `max` bytes of JSON. */
export function trimSample(context: Record<string, unknown>, max = SAMPLE_MAX): Record<string, unknown> {
  const stack =
    typeof context.stack === "string"
      ? context.stack
          .slice(0, STACK_MAX)
          .split("\n", STACK_LINES)
          .map((line) => line.slice(0, LINE_MAX))
          .join("\n")
      : context.stack;
  const base = stack === undefined ? context : { ...context, stack };
  for (const strings of [2_000, 500, 120]) {
    const sample = copy(base, strings) as Record<string, unknown>;
    if (Buffer.byteLength(JSON.stringify(sample)) <= max) return sample;
  }
  return { truncated: true, preview: JSON.stringify(copy(base, 120)).slice(0, Math.floor(max / 4)) };
}

/**
 * The entry for one `log("error", …)`. A browser report (`/api/log`, context `source: "client"`) carries the
 * page's own message and stack; a server error the log line, its cause and its stack.
 */
export function describeError(message: string, context: Record<string, unknown>): ErrorEntry {
  const source: ErrorSource = context.source === "client" ? "browser" : context.source === "bot" ? "bot" : "server";
  const cause = typeof context.error === "string" ? context.error.slice(0, TEXT_MAX) : "";
  const reported = typeof context.message === "string" ? context.message.slice(0, TEXT_MAX) : "";
  const subject = (source === "server" ? (cause ? `${message}: ${cause}` : message) : reported || message).slice(0, TEXT_MAX);
  return {
    source,
    fingerprint: fingerprint(source, subject, context.stack),
    message: scrub(subject, MESSAGE_MAX),
    sample: trimSample(context),
  };
}

/** Where too many different errors go: one group per source, counted, the latest sample kept. */
export function overflowEntry(entry: ErrorEntry): ErrorEntry {
  return {
    source: entry.source,
    fingerprint: `${entry.source}:overflow`,
    message: `Too many different ${entry.source} errors: folded together here`,
    sample: entry.sample,
  };
}

// -- Throttle ----------------------------------------------------------------

type Timer = { unref?: () => unknown };

interface Slot<E> {
  last: number;
  pending: number;
  entry: E | null;
  timer: Timer | null;
}

/** Keys kept at most: past it the idle ones are forgotten, then a new key is folded into its overflow key. */
export const KEYS_MAX = 1_000;

/**
 * At most one write per key and window: the first occurrence is written at once, the next ones counted and
 * written together when the window ends, with the latest entry. `write` may reject: `failed` hears of it, the
 * caller never does. Once `keysMax` keys are busy, a new one goes to `overflowOf(entry)` (dropped without it).
 */
export function createThrottle<E>(
  write: (entry: E, count: number) => Promise<unknown>,
  {
    windowMs = WRITE_WINDOW_MS,
    now = Date.now,
    failed = () => undefined,
    keysMax = KEYS_MAX,
    overflowOf,
  }: { windowMs?: number; now?: () => number; failed?: (error: unknown) => void; keysMax?: number; overflowOf?: (entry: E) => [string, E] } = {},
) {
  const slots = new Map<string, Slot<E>>();

  const fire = (entry: E, count: number) => {
    try {
      write(entry, count).catch(failed);
    } catch (error) {
      failed(error);
    }
  };

  const flush = (key: string) => {
    const slot = slots.get(key);
    if (!slot) return;
    slot.timer = null;
    if (!slot.pending || !slot.entry) return;
    const [entry, count] = [slot.entry, slot.pending];
    Object.assign(slot, { last: now(), pending: 0, entry: null });
    fire(entry, count);
  };

  const forgetIdle = () => {
    const at = now();
    for (const [key, slot] of slots) if (!slot.timer && at - slot.last >= windowMs) slots.delete(key);
  };

  return function record(key: string, entry: E, folded = false): void {
    const at = now();
    const slot = slots.get(key);
    if (!slot && !folded && slots.size >= keysMax) {
      forgetIdle();
      if (slots.size >= keysMax) {
        // Overflow keys are few (one per source) and may go past the limit.
        if (overflowOf) record(...overflowOf(entry), true);
        return;
      }
    }
    if (!slot || (!slot.timer && at - slot.last >= windowMs)) {
      slots.set(key, { last: at, pending: 0, entry: null, timer: null });
      fire(entry, 1);
      return;
    }
    slot.pending += 1;
    slot.entry = entry;
    if (!slot.timer) {
      const timer = setTimeout(() => flush(key), Math.max(0, slot.last + windowMs - at)) as Timer;
      timer.unref?.();
      slot.timer = timer;
    }
  };
}

// -- Admin list ----------------------------------------------------------------

export const ERROR_STATUSES = ["open", "resolved", "all"] as const;
export type ErrorStatus = (typeof ERROR_STATUSES)[number];

export function errorFilters(query: Record<string, string | string[] | undefined>): { source: ErrorSource | "all"; status: ErrorStatus } {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const source = one(query.source);
  const status = one(query.status);
  return {
    source: (ERROR_SOURCES as readonly string[]).includes(source ?? "") ? (source as ErrorSource) : "all",
    status: (ERROR_STATUSES as readonly string[]).includes(status ?? "") ? (status as ErrorStatus) : "open",
  };
}
