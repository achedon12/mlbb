import { LOCALES, type Locale } from "./config";

/** Prefixes internal addresses with the language, saving a proxy redirect per click and per crawl. */
const PREFIXED = new RegExp(`^/(${LOCALES.join("|")})(/|$|\\?|#)`);
const OUTSIDE_LOCALE =
  /^\/(api|_next|visuels|feed\.xml|sitemap\.xml|robots\.txt|opengraph-image|manifest\.webmanifest|icon\.svg|sw\.js)(\/|$|\?|#)/;

export function prefix(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  if (PREFIXED.test(href) || OUTSIDE_LOCALE.test(href)) return href;
  return href === "/" ? `/${locale}` : `/${locale}${href}`;
}
