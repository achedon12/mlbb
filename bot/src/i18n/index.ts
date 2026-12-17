import en from "./en.json" with { type: "json" };

/**
 * Every text of the bot, in English, in one file (`en.json`): command names
 * and descriptions, replies, embeds, buttons, modals and automatic posts.
 * The bot speaks English only: no per-server or per-member language.
 *
 * Keys are dotted paths in the file ("ui.common.error"); `{name}` in a text
 * is replaced by the matching variable.
 */

export type Messages = Record<string, unknown>;

export const MESSAGES: Messages = en;

/** Language of the links to mlbbdex.com, of the site's data and of dates and numbers. */
export const LANGUAGE = "en";

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

export type Vars = Record<string, string | number>;

/** The text of a key with its variables filled in, the key itself when it is missing. */
export function t(key: string, vars?: Vars): string {
  const text = lookup(MESSAGES, key) ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match)) : text;
}

export type Translator = (key: string, vars?: Vars) => string;

/** Whether a key exists (a test checks every key the code uses). */
export function hasText(key: string): boolean {
  return lookup(MESSAGES, key) !== undefined;
}

/** Every leaf key of a messages object, dotted ("ui.common.error"). */
export function leafKeys(messages: Messages, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object" ? leafKeys(v as Messages, key) : [key];
  });
}

/** Number with English grouping (1,234.5). */
export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat(LANGUAGE, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}

/** A rate already expressed in percent (52.3 for 52.3%). */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LANGUAGE, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** "December 2026" for "2026-12". */
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat(LANGUAGE, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
}

/** "December 14" for "2026-12-14". */
export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat(LANGUAGE, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}
