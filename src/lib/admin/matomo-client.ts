import { log } from "@/lib/log";

/**
 * Reading side of Matomo (its Reporting API), for the site's admin panel.
 * The tracking side is `analytics.ts` (browser) and `api-tracking.ts`.
 *
 * The instance is shared with other sites: only the two site ids of the
 * environment are ever asked for, each a plain number (Matomo also accepts
 * "all" or "1,2", which would read the neighbours).
 *
 * The token (`MATOMO_API_TOKEN`, the one `api-tracking.ts` already uses) may
 * hold rights over every site of the instance, so this module is narrow by
 * construction: only the reports of `METHODS`, all read-only, with only the
 * parameters of `PARAMETERS`; the site and the address come from the server's
 * environment, set last, and nothing a caller passes can replace them. No
 * route exposes it.
 *
 * The token leaves in one place, the body of a POST to that instance: never
 * in an address (Matomo refuses it there, and access logs would keep it),
 * never in a log, never in what is returned. A redirect is an error, so it
 * cannot be carried elsewhere.
 */

export type MatomoSite = "site" | "api";
/**
 * - `unconfigured`: the token or the site id is not set;
 * - `refused`: Matomo does not accept the token for that site;
 * - `unavailable`: no answer in time, or an error answer;
 * - `unreadable`: an answer that is not the expected one.
 */
export type MatomoFailure = "unconfigured" | "refused" | "unavailable" | "unreadable";

export class MatomoError extends Error {
  constructor(readonly reason: MatomoFailure) {
    super(`matomo: ${reason}`);
  }
}

interface MatomoConfig {
  endpoint: string;
  siteId: string;
  token: string;
}

export function matomoConfig(which: MatomoSite, env: Record<string, string | undefined> = runtimeEnv()): MatomoConfig | null {
  const token = env.MATOMO_API_TOKEN?.trim();
  const siteId = (which === "site" ? env.NEXT_PUBLIC_MATOMO_SITE_ID : env.MATOMO_API_SITE_ID)?.trim();
  const base = env.NEXT_PUBLIC_MATOMO_URL?.trim();
  if (!token || !base || !siteId || !/^[1-9]\d{0,8}$/.test(siteId)) return null;
  try {
    const endpoint = new URL("index.php", base.endsWith("/") ? base : `${base}/`);
    if (endpoint.protocol !== "https:" && endpoint.protocol !== "http:") return null;
    return { endpoint: endpoint.href, siteId, token };
  } catch {
    return null;
  }
}

/** Named one by one: the NEXT_PUBLIC_ ones are replaced at build time, which a lookup on `process.env` as a whole would miss. */
const runtimeEnv = () => ({
  MATOMO_API_TOKEN: process.env.MATOMO_API_TOKEN,
  MATOMO_API_SITE_ID: process.env.MATOMO_API_SITE_ID,
  NEXT_PUBLIC_MATOMO_URL: process.env.NEXT_PUBLIC_MATOMO_URL,
  NEXT_PUBLIC_MATOMO_SITE_ID: process.env.NEXT_PUBLIC_MATOMO_SITE_ID,
});

/** A long period is computed by Matomo on its first request: 16 s measured for a week of the API site. */
const TIMEOUT_MS = 40_000;

/** Every report this site reads. All of them only read: nothing else of Matomo's API can be called from here. */
export const METHODS = [
  "Actions.get",
  "Actions.getEntryPageUrls",
  "Actions.getPageUrls",
  "Actions.getSiteSearchKeywords",
  "Actions.getSiteSearchNoResultKeywords",
  "DevicesDetection.getBrowsers",
  "DevicesDetection.getType",
  "Events.getAction",
  "Events.getCategory",
  "Goals.get",
  "Goals.getGoals",
  "Live.getCounters",
  "Referrers.getAll",
  "Referrers.getReferrerType",
  "UserCountry.getCountry",
  "VisitFrequency.get",
  "VisitsSummary.get",
] as const;
const PARAMETERS = ["period", "date", "filter_limit", "flat", "expanded", "secondaryDimension", "idGoal", "lastMinutes"] as const;

export type Query = { method: (typeof METHODS)[number] } & Partial<Record<(typeof PARAMETERS)[number], string | number>>;

/** One report's query string; throws, before anything is sent, on a method or a parameter outside the lists. */
function queryString({ method, ...rest }: Query, siteId: string): string {
  if (!METHODS.includes(method)) throw new Error("matomo: method not allowed");
  const params = new URLSearchParams({ method });
  for (const [key, value] of Object.entries(rest)) {
    if (!(PARAMETERS as readonly string[]).includes(key)) throw new Error("matomo: parameter not allowed");
    params.set(key, String(value));
  }
  params.set("language", "en");
  params.set("idSite", siteId);
  return params.toString();
}

const isError = (x: unknown): x is { result: "error"; message?: unknown } =>
  typeof x === "object" && x !== null && (x as { result?: unknown }).result === "error";
const isRefusal = (x: { message?: unknown }) => /token|authenticat|access|permission/i.test(String(x.message ?? ""));

/**
 * Several reports in one request (`API.getBulkRequest`), in order. A report
 * Matomo could not make is null, the others stand; all of them failing is a
 * failure of the whole.
 */
export async function matomoBulk(which: MatomoSite, queries: Query[], fetcher: typeof fetch = fetch): Promise<unknown[]> {
  const config = matomoConfig(which);
  if (!config) throw new MatomoError("unconfigured");
  const body = new URLSearchParams({ module: "API", method: "API.getBulkRequest", format: "json", token_auth: config.token });
  queries.forEach((query, i) => body.set(`urls[${i}]`, queryString(query, config.siteId)));

  let answer: unknown;
  let status = 0;
  try {
    const response = await fetcher(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    status = response.status;
    answer = await response.json().catch(() => undefined);
  } catch {
    // The cause is not kept: nothing about the request may reach a log.
    throw failure("unavailable", which);
  }
  if (status === 401 || status === 403) throw failure("refused", which);
  if (status >= 400) throw failure("unavailable", which);
  if (isError(answer)) throw failure(isRefusal(answer) ? "refused" : "unavailable", which);
  if (!Array.isArray(answer) || answer.length !== queries.length) throw failure("unreadable", which);
  const errors = answer.filter(isError);
  if (errors.length === answer.length) throw failure(errors.some(isRefusal) ? "refused" : "unavailable", which);
  return answer.map((part) => (isError(part) ? null : part));
}

function failure(reason: MatomoFailure, which: MatomoSite): MatomoError {
  void log("warning", "matomo: report not read", { reason, site: which });
  return new MatomoError(reason);
}

// ── Cache ────────────────────────────────────────────────────────────

/**
 * A report as the page shows it. `stale`: Matomo did not answer this time,
 * these are the figures read at `at`.
 */
export type Report<T> = { ok: true; data: T; at: number; stale: boolean } | { ok: false; reason: MatomoFailure };

interface Entry {
  at: number;
  data?: unknown;
  /** Last failure: not asked again before `RETRY_MS`, so a dead Matomo does not cost every view its timeout. */
  failed?: { at: number; reason: MatomoFailure };
  pending?: Promise<unknown>;
}

const RETRY_MS = 30_000;
/** How long figures may be shown past their refresh when Matomo is down. */
const STALE_MS = 6 * 3600_000;
const MAX_ENTRIES = 100;
const entries = new Map<string, Entry>();

/** For tests. */
export const clearMatomoCache = () => entries.clear();

/** One report, kept in memory for `ttlMs`; views asking at the same time share one request. */
export async function cachedReport<T>(key: string, ttlMs: number, load: () => Promise<T>, now = Date.now()): Promise<Report<T>> {
  let entry = entries.get(key);
  if (!entry) {
    entry = { at: 0 };
    entries.set(key, entry);
    // Keys carry the day: yesterday's go first.
    for (const old of entries.keys()) {
      if (entries.size <= MAX_ENTRIES) break;
      entries.delete(old);
    }
  }
  const held = entry;
  if (held.data !== undefined && now - held.at < ttlMs) return { ok: true, data: held.data as T, at: held.at, stale: false };

  const fallback = (reason: MatomoFailure): Report<T> =>
    held.data !== undefined && now - held.at < STALE_MS ? { ok: true, data: held.data as T, at: held.at, stale: true } : { ok: false, reason };
  if (held.failed && now - held.failed.at < RETRY_MS) return fallback(held.failed.reason);

  held.pending ??= load().finally(() => (held.pending = undefined));
  try {
    const data = (await held.pending) as T;
    held.data = data;
    held.at = now;
    held.failed = undefined;
    return { ok: true, data, at: now, stale: false };
  } catch (error) {
    const reason = error instanceof MatomoError ? error.reason : "unreadable";
    // Not configured is known without asking: nothing to hold back.
    if (reason !== "unconfigured") held.failed = { at: now, reason };
    return fallback(reason);
  }
}
