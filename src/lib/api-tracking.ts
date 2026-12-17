import names from "@/data/game/names.json";
import { site } from "@/lib/site";

/**
 * Reports public API calls to Matomo (its own site). Called from the proxy because `force-static` routes
 * are served from cache without their handler running; the status is therefore derived (`apiStatus`).
 * Never delays the response: not awaited, two-second timeout, failures swallowed.
 */

const PREFIX = "/api/v1";
const ENDPOINTS = new Set(["heroes", "items", "patches", "rankings", "skins", "events", "emblems", "spells"]);
const HEROES = new Set(Object.keys(names));
const HERO_DETAILS = new Set(["counters", "builds"]);
// Past this many pending hits new ones are dropped, so a hanging Matomo cannot pile up connections.
const MAX_IN_FLIGHT = 64;
const TIMEOUT_MS = 2000;

export type ApiTrackingConfig = {
  endpoint: string;
  siteId: string;
  token?: string;
};

export type ApiCall = {
  url: URL;
  method: string;
  headers: Headers;
  ip: string | null;
  /** Only when the proxy answered itself (429). */
  status?: number;
};

/** Read at runtime: setting the site id must not need an image rebuild. */
export function apiTrackingConfig(): ApiTrackingConfig | null {
  const siteId = process.env.MATOMO_API_SITE_ID?.trim();
  const matomo = process.env.NEXT_PUBLIC_MATOMO_URL?.trim();
  if (!siteId || !matomo) return null;
  let endpoint: string;
  try {
    endpoint = new URL("matomo.php", matomo.endsWith("/") ? matomo : `${matomo}/`).href;
  } catch {
    return null;
  }
  const token = process.env.MATOMO_API_TOKEN?.trim();
  return { endpoint, siteId, ...(token ? { token } : {}) };
}

function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** Slugs replaced so Matomo groups them in one row; `null` outside the public API, which is never tracked. */
export function endpointPattern(pathname: string): string | null {
  if (pathname !== PREFIX && !pathname.startsWith(`${PREFIX}/`)) return null;
  const parts = pathname.slice(PREFIX.length).split("/").filter(Boolean);
  if (parts.length === 1 && ENDPOINTS.has(parts[0]!)) return parts[0]!;
  if (parts.length === 2 && parts[0] === "heroes") return "heroes/{slug}";
  if (parts.length === 3 && parts[0] === "heroes" && HERO_DETAILS.has(parts[2]!)) return `heroes/{slug}/${parts[2]}`;
  if (parts.length === 2 && parts[0] === "patches") return "patches/{version}";
  return "(unknown)";
}

/** Mirrors the route handlers; a unit test runs the handlers against it so the two cannot drift apart. */
export function apiStatus(pathname: string, method: string): number {
  const pattern = endpointPattern(pathname);
  if (pattern === null || pattern === "(unknown)") return 404;
  if (method !== "GET" && method !== "HEAD") return 405;
  if (pattern.startsWith("heroes/{slug}")) {
    const slug = decoded(pathname.split("/").filter(Boolean)[3]!);
    return HEROES.has(slug) ? 200 : 404;
  }
  return 200;
}

export function optedOut(headers: Headers): boolean {
  return headers.get("dnt")?.trim() === "1" || headers.get("sec-gpc")?.trim() === "1";
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  return `?${search}`;
}

const random = () => String(Math.floor(Math.random() * 1e10));

/** A page view (grouped by endpoint) plus an event carrying the status, which a page view has no field for. */
export function apiHit(
  call: ApiCall,
  config: ApiTrackingConfig,
  now = Date.now(),
): { endpoint: string; body: string } | null {
  const pattern = endpointPattern(call.url.pathname);
  // A CORS preflight would count the call that follows it twice.
  if (pattern === null || call.method === "OPTIONS" || optedOut(call.headers)) return null;
  const status = call.status ?? apiStatus(call.url.pathname, call.method);

  const common = {
    rec: "1",
    idsite: config.siteId,
    apiv: "1",
    send_image: "0",
    // Behind the reverse proxy the request's host can be the container's: use the public origin.
    url: `${site.url}${call.url.pathname}${call.url.search}`,
    urlref: call.headers.get("referer") ?? undefined,
    ua: call.headers.get("user-agent") ?? undefined,
    // API consumers are scripts, which Matomo would otherwise drop as bots.
    bots: "1",
    // Without a token Matomo ignores both and every caller looks like one visitor.
    ...(config.token
      ? {
          cip: call.ip ?? undefined,
          cdt: String(Math.floor(now / 1000)),
        }
      : {}),
  };

  const requests = [
    query({ ...common, action_name: `API / ${pattern}`, rand: random() }),
    query({ ...common, e_c: "API", e_a: pattern, e_n: String(status), rand: random() }),
  ];
  return {
    endpoint: config.endpoint,
    body: JSON.stringify({ requests, ...(config.token ? { token_auth: config.token } : {}) }),
  };
}

let inFlight = 0;

/** Always resolves; only there for `waitUntil`. */
export function trackApiCall(call: ApiCall): Promise<void> {
  const config = apiTrackingConfig();
  if (!config || inFlight >= MAX_IN_FLIGHT) return Promise.resolve();
  const hit = apiHit(call, config);
  if (!hit) return Promise.resolve();

  inFlight += 1;
  return (async () => {
    try {
      const response = await fetch(hit.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: hit.body,
        cache: "no-store",
        // The body carries the token: a redirect must not forward it.
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await response.body?.cancel();
    } catch {
      // Losing one count beats a log line per call, and the request may hold the token.
    } finally {
      inFlight -= 1;
    }
  })();
}
