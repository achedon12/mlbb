import { NextResponse } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { absoluteUrl } from "@/lib/site";

/**
 * The data comes from a CC BY-SA wiki: every response credits the source in its headers. Cached generously:
 * the data only changes at the weekly sync.
 */
/** Liquipedia, which the patch list and some patch notes come from. */
export const LIQUIPEDIA_CREDIT = {
  name: "Liquipedia",
  url: "https://liquipedia.net/mobilelegends/",
  license: "CC BY-SA 3.0",
};

export function responseApi(data: unknown, options: { total?: number; liquipedia?: boolean } = {}) {
  return NextResponse.json(
    {
      data,
      ...(options.total !== undefined ? { total: options.total } : {}),
      source: {
        name: "Mobile Legends Wiki",
        url: "https://mobilelegends.fandom.com",
        license: "CC BY-SA",
      },
      ...(options.liquipedia ? { sources: [LIQUIPEDIA_CREDIT] } : {}),
    },
    {
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        // An HTTP header only accepts Latin-1: no em dash here.
        "X-Data-License": options.liquipedia ? "CC BY-SA / Mobile Legends Wiki, Liquipedia" : "CC BY-SA / Mobile Legends Wiki",
      },
    },
  );
}

export function notFound(what: string) {
  return NextResponse.json(
    { error: `${what} not found` },
    { status: 404, headers: { "Access-Control-Allow-Origin": "*" } },
  );
}

/** English when absent or unknown, as the API always answered. */
export function localeParam(settings: URLSearchParams): Locale {
  const requested = settings.get("locale") ?? DEFAULT_LOCALE;
  return isLocale(requested) ? requested : DEFAULT_LOCALE;
}

/** Third parties (Discord embeds) cannot resolve "/visuels/..." and only accept https URLs. */
export function absoluteImage(path: string | null | undefined): string | null {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : absoluteUrl(path);
}
