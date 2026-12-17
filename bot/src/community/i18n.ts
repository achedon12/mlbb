import { makeView, type View } from "../embeds/common.js";
import { t as baseT, type Locale, type Messages, type Vars } from "../i18n/index.js";
import en from "../i18n/events/en.json" with { type: "json" };
import es from "../i18n/events/es.json" with { type: "json" };
import fr from "../i18n/events/fr.json" with { type: "json" };
import id from "../i18n/events/id.json" with { type: "json" };
import it from "../i18n/events/it.json" with { type: "json" };

/**
 * The texts of the official server's monthly tier list vote and weekly
 * challenge (`i18n/events/*.json`), read under `events.`; every other key
 * goes to the bot's own catalogue. Kept apart from it: these features
 * exist in one server only.
 */

export const EVENT_MESSAGES: Record<Locale, Messages> = { en, fr, it, es, id };

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match)) : text;

/** An event text (`events.…`), English when missing, the key as a last resort; anything else from the bot's catalogue. */
export function eventT(locale: Locale, key: string, vars?: Vars): string {
  if (!key.startsWith("events.")) return baseT(locale, key, vars);
  const rest = key.slice("events.".length);
  return fill(lookup(EVENT_MESSAGES[locale], rest) ?? lookup(EVENT_MESSAGES.en, rest) ?? key, vars);
}

/** A view whose translator also knows the event texts. */
export function eventView(locale: Locale, siteUrl: string, campaign: string): View {
  return { ...makeView(locale, siteUrl, campaign), t: (key, vars) => eventT(locale, key, vars) };
}

/** "décembre 2026" for "2026-12". */
export function monthLabel(locale: Locale, month: string): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
}

/** "14 décembre" for "2026-12-14". */
export function dayLabel(locale: Locale, day: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}
