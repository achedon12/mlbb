import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, localeFromHeader, type Locale } from "@/i18n/config";
import { trackApiCall } from "@/lib/api-tracking";
import { clientAddress } from "@/lib/client-address";
import { signInRedirect } from "@/lib/sign-in-gate";

/**
 * Language prefix redirects, per-IP API rate limiting, and API hit tracking. Tracking lives here
 * because cached static routes never run their handler, while the proxy sees every request.
 */

// ── Rate limiting ──────────────────────────────────────────────────
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 90;
const buckets = new Map<string, { count: number; reset: number }>();

/** Never awaited: `waitUntil` lets the hit finish after the response has left. */
function countApiCall(request: NextRequest, event: NextFetchEvent, status?: number) {
  const ip = clientAddress(request.headers);
  event.waitUntil(
    trackApiCall({ url: request.nextUrl, method: request.method, headers: request.headers, ip, status }),
  );
}

/** The bot's HMAC-signed internal routes have their own, higher limit (`src/lib/bot/internal.ts`). */
const isBotInternal = (path: string) => path.startsWith("/api/bot/") && !path.startsWith("/api/bot/votes/");

function rateLimitApi(request: NextRequest, event: NextFetchEvent) {
  // `/api/support` is fetched on every page load: counting it would spend visitors' API budget.
  const path = request.nextUrl.pathname;
  if (path === "/api/health" || path === "/api/support" || isBotInternal(path)) return NextResponse.next();
  // The address nginx saw, so a forged left-most entry cannot get a fresh window per request.
  const ip = clientAddress(request.headers) ?? "unknown";
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || now > bucket.reset) {
    buckets.set(ip, { count: 1, reset: now + WINDOW_MS });
  } else {
    bucket.count += 1;
    if (bucket.count > MAX_PER_WINDOW) {
      // Only the first refusal of a window is tracked, so hammering does not flood the stats.
      if (bucket.count === MAX_PER_WINDOW + 1) countApiCall(request, event, 429);
      const retryAfter = Math.max(1, Math.ceil((bucket.reset - now) / 1000));
      return NextResponse.json(
        { error: "Too many requests. Try again in a moment." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }
  }
  if (buckets.size > 10_000) {
    for (const [key, value] of buckets) if (now > value.reset) buckets.delete(key);
  }
  countApiCall(request, event);
  return NextResponse.next();
}

// ── Language ───────────────────────────────────────────────────────
function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("langue")?.value;
  if (cookie && isLocale(cookie)) return cookie;

  return localeFromHeader(request.headers.get("accept-language")) ?? DEFAULT_LOCALE;
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) return rateLimitApi(request, event);

  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const signIn = signInRedirect(pathname, (name) => request.cookies.has(name));
    let response = NextResponse.next();
    if (signIn) {
      const url = request.nextUrl.clone();
      const [path, search] = signIn.split("?");
      url.pathname = path;
      url.search = search ? `?${search}` : "";
      response = NextResponse.redirect(url, 307);
    }
    if (request.cookies.get("langue")?.value !== first) {
      response.cookies.set("langue", first, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
    }
    return response;
  }

  const locale = preferredLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url);
  response.cookies.set("langue", locale, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/|.*\\..*|feed\\.xml|sitemap\\.xml|robots\\.txt|opengraph-image|manifest\\.webmanifest|icon).*)",
    "/api/:path*",
  ],
};
