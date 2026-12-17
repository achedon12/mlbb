/**
 * Languages, served by URL prefix. Everything language-dependent derives from this list,
 * including the translate scripts that parse it (see docs/wiki/Translations.md).
 */
/** Codes double as URL segments: lowercase, no region (`pt` is Brazilian; `fil` is what browsers send). */
export const LOCALES = ["en", "fr", "it", "es", "id", "fil", "th", "pt", "ru"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_NAME: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  it: "Italiano",
  es: "Español",
  id: "Bahasa Indonesia",
  fil: "Filipino",
  th: "ไทย",
  pt: "Português (Brasil)",
  ru: "Русский",
};

export const LOCALE_HTML: Record<Locale, string> = {
  en: "en",
  fr: "fr-FR",
  it: "it-IT",
  es: "es-ES",
  id: "id-ID",
  fil: "fil-PH",
  th: "th-TH",
  pt: "pt-BR",
  ru: "ru-RU",
};

/** Bare codes reach every French or Spanish reader; Portuguese says it is Brazilian. */
export const LOCALE_HREFLANG: Record<Locale, string> = {
  ...(Object.fromEntries(LOCALES.map((l) => [l, l])) as Record<Locale, string>),
  pt: "pt-BR",
};

/** Thai's default calendar is Buddhist (2569 for 2026): every language counts years the same way. */
export const LOCALE_INTL: Record<Locale, string> = {
  ...LOCALE_HTML,
  th: "th-TH-u-ca-gregory",
};

/** A language's name for use inside a sentence, unlike the capitalized selector label. */
export function languageName(locale: Locale): string {
  return new Intl.DisplayNames([LOCALE_HTML[locale]], { type: "language", fallback: "none" }).of(locale) ?? LOCALE_NAME[locale];
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Older systems send Tagalog `tl` for Filipino. */
const LANGUAGE_ALIASES: Record<string, Locale> = { tl: "fil" };

export function localeFromHeader(header: string | null): Locale | null {
  for (const entry of header?.split(",") ?? []) {
    // The primary subtag only: "fil-PH" is "fil", not "fi" (Finnish).
    const code = entry.split(";")[0]!.trim().split("-")[0]!.toLowerCase();
    const locale = LANGUAGE_ALIASES[code] ?? code;
    if (isLocale(locale)) return locale;
  }
  return null;
}
