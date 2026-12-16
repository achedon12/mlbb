/**
 * The one way the sync scripts talk to the community API (arena.rone.dev).
 *
 * The API is a free service run by one person, limited to 50 requests per
 * 10 seconds. Its author asked for three things, all handled here:
 *
 * - each address asked once per run: a second call for the same address
 *   gets the same answer (same promise while it is in flight);
 * - answers kept on disk, so a retried step or a second run the same day does
 *   not ask again: the hero catalogue (hero list and sheets, items, emblems,
 *   spells, roles, ranks, combos) for days, since it only changes with a
 *   patch; the list of heroes, which tells a release, and the measures (academy counters, builds, trends, teammates, the
 *   ranking, duos) until the next daily run;
 * - requests spaced out: at most `inFlight` at once, and never two starting
 *   closer than `minInterval` ms. With the defaults (3 at once, 350 ms apart),
 *   a run never starts more than 29 requests in 10 seconds, against the API's
 *   limit of 50. A 429 or 503 waits as long as `Retry-After` asks, or longer at
 *   each attempt, and holds back every other request meanwhile.
 *
 * A failure (timeout, server error after every attempt) is not cached: the
 * next run asks again. A 404 is: the API has nothing for this address.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export const ARENA = "https://arena.rone.dev/api";

const HOUR = 3600 * 1000;
/** Measures: kept until the next day's run (runs are 24 hours apart). */
export const MEASURES_TTL = 20 * HOUR;
/** Catalogue: only changes with a game patch. */
export const CATALOGUE_TTL = 72 * HOUR;

/** Addresses asked again every day: ranked measurements, and the hero list (a release shows there first). */
const MEASURES = [
  /\/api\/heroes\/?$/,
  /\/academy\/heroes\/[^/]+\/(counters|builds|teammates|trends|recommended|win-rate)\b/,
  /\/heroes\/rank\b/,
  /\/heroes\/[^/]+\/compatibility\b/,
];

/** How long an answer from this address stays valid. */
export function ttlFor(url) {
  const { pathname } = new URL(url);
  return MEASURES.some((re) => re.test(pathname)) ? MEASURES_TTL : CATALOGUE_TTL;
}

/** Seconds of a `Retry-After` header as milliseconds, or null. */
function retryAfter(header) {
  if (!header) return null;
  const s = Number(header);
  if (Number.isFinite(s) && s >= 0) return Math.min(s * 1000, 120000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.min(Math.max(date - Date.now(), 0), 120000);
}

/**
 * @param {object} options
 * @param {string} options.userAgent
 * @param {string | null} [options.cacheDir]  null: no disk cache
 * @param {number} [options.minInterval]      ms between two request starts
 * @param {number} [options.inFlight]         requests running at once
 * @param {number} [options.timeout]          ms before a request is abandoned
 * @param {typeof fetch} [options.fetch]
 * @param {() => number} [options.now]
 * @param {(ms: number) => Promise<void>} [options.sleep]
 */
export function createArenaClient({
  userAgent,
  cacheDir = null,
  minInterval = 350,
  inFlight = 3,
  timeout = 30000,
  fetch: fetchImpl = globalThis.fetch,
  now = Date.now,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  const pending = new Map();
  const stats = { network: 0, cached: 0, deduplicated: 0, failed: 0, throttled: 0 };

  // Request slots: `inFlight` at most, starts at least `minInterval` apart.
  let running = 0;
  let nextStart = 0;
  const waiting = [];
  async function slot() {
    if (running >= inFlight) await new Promise((resolve) => waiting.push(resolve));
    running += 1;
    const at = Math.max(nextStart, now());
    nextStart = at + minInterval;
    const wait = at - now();
    if (wait > 0) await sleep(wait);
  }
  function release() {
    running -= 1;
    waiting.shift()?.();
  }

  const fileOf = (url) => path.join(cacheDir, `${createHash("sha1").update(url).digest("hex")}.json`);

  async function fromDisk(url) {
    if (!cacheDir) return undefined;
    try {
      const entry = JSON.parse(await readFile(fileOf(url), "utf8"));
      if (entry.url !== url || now() - entry.at > ttlFor(url)) return undefined;
      return entry.body;
    } catch {
      return undefined;
    }
  }

  async function toDisk(url, body) {
    if (!cacheDir) return;
    try {
      await mkdir(cacheDir, { recursive: true });
      const file = fileOf(url);
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify({ url, at: now(), body }));
      await rename(tmp, file);
    } catch {
      // A cache that cannot be written only costs a request next time.
    }
  }

  /** One network request, with its attempts. Resolves to the JSON, null on 404; throws otherwise. */
  async function ask(url, attempts) {
    let lastError = null;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      await slot();
      let wait = 0;
      try {
        stats.network += 1;
        const response = await fetchImpl(url, {
          headers: { "User-Agent": userAgent },
          signal: AbortSignal.timeout(timeout),
        });
        if (response.ok) return await response.json();
        if (response.status === 404) return null;
        lastError = new Error(`HTTP ${response.status}`);
        if (response.status === 429 || response.status === 503) {
          stats.throttled += 1;
          wait = retryAfter(response.headers.get("retry-after")) ?? 5000 * attempt;
          // Nobody else starts before the API has had its rest.
          nextStart = Math.max(nextStart, now() + wait);
        } else if (response.status < 500) {
          break; // a client error will not change on retry
        }
      } catch (error) {
        lastError = error;
      } finally {
        release();
      }
      if (attempt < attempts) await sleep(wait || 1000 * 2 ** attempt);
    }
    stats.failed += 1;
    throw lastError ?? new Error("API unreachable");
  }

  /**
   * JSON from an API address. Null when the API has nothing for it (404) or,
   * unless `required`, when it does not answer after `attempts` tries.
   */
  async function json(url, { attempts = 3, required = false } = {}) {
    let promise = pending.get(url);
    if (promise) {
      stats.deduplicated += 1;
    } else {
      promise = (async () => {
        const cached = await fromDisk(url);
        if (cached !== undefined) {
          stats.cached += 1;
          return cached;
        }
        const body = await ask(url, attempts);
        await toDisk(url, body);
        return body;
      })();
      pending.set(url, promise);
      // A failure is not kept: a later call in the same run may try again.
      promise.catch(() => pending.delete(url));
    }
    if (required) return promise;
    return promise.catch(() => null);
  }

  /** One line for the end of a run. */
  function summary() {
    const { network, cached, deduplicated, failed, throttled } = stats;
    return `arena.rone.dev: ${network} requests sent, ${cached} answers from the cache, ${deduplicated} duplicates avoided, ${failed} addresses failed, ${throttled} rate-limit answers`;
  }

  return { json, stats, summary };
}
