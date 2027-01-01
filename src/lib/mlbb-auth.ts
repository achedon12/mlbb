/**
 * Game account login. Everything goes through the server: the token is never
 * exposed to the browser, and no password is ever requested or transmitted.
 */
import { createHash } from "node:crypto";
import {
  cdnImage,
  ID,
  readDetailMatch,
  readFrequentHeroes,
  readJson,
  readMatches,
  readStats,
  seasonsOf,
  type FrequentHero,
  type Page,
  type Participant,
  type MatchSummary,
  type StatsPlayer,
} from "@/lib/player-api";
import { logError } from "@/lib/log";
import { createBreaker, isOutage } from "@/lib/circuit-breaker";
import { createRateGate, type Priority } from "@/lib/rate-gate";

const BASE = "https://arena.rone.dev/api/user";

/**
 * Moonton authentication subsystem. Separate from the battle report: this is
 * the service that manages accounts, and it stays online when match statistics
 * are down. The token obtained through the login flow is accepted there as is.
 */
const MOONTON = "https://sg-api.mobilelegends.com/base";
const X_ACTID = "2728785";
const X_APPID = "2713644";
const BROWSER =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const UA = "MLBBDex/1.0 (+https://mlbbdex.com)";

export interface Friend {
  name: string;
  /** Avatar path on the CDN, or null for the default avatar. */
  avatar: string | null;
}

export interface Profile {
  roleId: number;
  zoneId: number;
  name: string;
  level: number;
  rankCurrent: number;
  rankMax: number;
  country: string;
  avatar: string | null;
}

/** Past this, a read gives up: a page must not hang on a slow service. */
const READ_TIMEOUT_MS = 7000;

/**
 * Sending the code and checking it go through the relay to Moonton, which
 * can take well over seven seconds when the game's service is busy. The
 * player is waiting on a form, not loading a page, so they get more time.
 */
const LOGIN_TIMEOUT_MS = 20000;

/** True for the abort of `AbortSignal.timeout`: slow, not down. */
function isTimeout(e: unknown): boolean {
  return e instanceof Error && e.name === "TimeoutError";
}

/**
 * One breaker per host: arena.rone.dev (login, profile, matches) and
 * Moonton's own account service (friends) fail independently.
 */
const arena = createBreaker();
const moonton = createBreaker();

/**
 * Every visitor's calls to arena.rone.dev leave from this server's address,
 * and the service allows 25 requests per 10 s per address (since 31 December 2026). One shared budget:
 * 6 calls at once, then 1.5 a second, so at most 21 in any 10 s, leaving room for the data sync's ranking step. A busy moment
 * queues calls for a second or two instead of drawing 429s that pause the
 * service for everyone. Signing in and the profile pass before match lists
 * and details.
 */
const ARENA_BURST = 6;
const ARENA_PER_SECOND = 1.5;
/** Past this wait, a call gives up: the page shows "unavailable" rather than hanging. */
const ARENA_MAX_WAIT_MS = 5000;
const arenaGate = createRateGate({ burst: ARENA_BURST, perSecond: ARENA_PER_SECOND, maxWaitMs: ARENA_MAX_WAIT_MS });

/** Closes both breakers, empties the shared budget and the caches. For tests. */
export function resetBreakers(): void {
  arena.reset();
  moonton.reset();
  arenaGate.reset();
  MEMORY.clear();
  SHARED_MATCHES.clear();
  VERIFIED.clear();
}

/**
 * A call to arena.rone.dev, or null without touching the network while the
 * breaker is open after a 429 or a 5xx.
 */
async function apiCall(
  path: string,
  options: RequestInit = {},
  timeoutMs = READ_TIMEOUT_MS,
  priority: Priority = "low",
): Promise<Response | null> {
  if (arena.paused()) return null;
  if (!(await arenaGate.acquire(priority))) return null;
  // The breaker may have opened while this call waited its turn.
  if (arena.paused()) return null;
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      ...options.headers,
    },
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  arena.record(response.status, response.headers.get("retry-after"));
  return response;
}

/**
 * Requests a verification code in the player's in-game mailbox.
 * Does not reveal whether the account exists: an unknown ID fails just like
 * an unavailable service, with no exploitable difference.
 */
export async function sendCode(
  roleId: number,
  zoneId: number,
): Promise<{ ok: boolean; reason?: string }> {
  try {
    const response = await apiCall(
      "/auth/send-vc",
      { method: "POST", body: JSON.stringify({ role_id: roleId, zone_id: zoneId }) },
      LOGIN_TIMEOUT_MS,
      "high",
    );
    // Overloaded or down: not a verdict on the account.
    if (!response || isOutage(response.status)) return { ok: false, reason: "loginForm.errors.unavailable" };

    const data = (await response.json()) as { code?: number; message?: string };
    if (response.ok && data.code === 0) return { ok: true };

    // errorInvalidZoneId / null role: the input matches no account.
    // Reasons are catalogue keys: the form translates them.
    return { ok: false, reason: "loginForm.errors.unknown" };
  } catch (e) {
    void logError("sending the verification code (arena.rone.dev)", e);
    // Moonton may still deliver the code after we stop waiting.
    if (isTimeout(e)) return { ok: false, reason: "loginForm.errors.slow" };
    return { ok: false, reason: "loginForm.errors.unavailable" };
  }
}

/**
 * Exchanges the code for an access token (a JWT valid several days). The code
 * goes as a string: as a number, "0123" would lose its leading zero.
 */
export async function connect(
  roleId: number,
  zoneId: number,
  code: string,
): Promise<{ ok: true; token: string } | { ok: false; reason: string }> {
  if (!/^\d{4}$/.test(code)) return { ok: false, reason: "loginForm.errors.code" };
  try {
    const response = await apiCall(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ role_id: roleId, zone_id: zoneId, vc: Number(code) }) },
      LOGIN_TIMEOUT_MS,
      "high",
    );
    // Overloaded or down: not a verdict on the code.
    if (!response || isOutage(response.status)) return { ok: false, reason: "loginForm.errors.unavailable" };

    const data = (await response.json()) as {
      code?: number;
      data?: { jwt?: string };
    };

    if (response.ok && data.code === 0 && data.data?.jwt) {
      return { ok: true, token: data.data.jwt };
    }
    return { ok: false, reason: "loginForm.errors.wrongCode" };
  } catch (e) {
    void logError("exchanging the code for a token (arena.rone.dev)", e);
    if (isTimeout(e)) return { ok: false, reason: "loginForm.errors.slow" };
    return { ok: false, reason: "loginForm.errors.unavailable" };
  }
}

/** State of an authenticated response; a Moonton outage must not read as an expired session. */
export type Result<T> =
  | { status: "ok"; data: T }
  | { status: "expired" }
  | { status: "unavailable" };

async function authenticated<T>(
  path: string,
  token: string,
  transform: (data: unknown) => T,
  priority: Priority = "low",
): Promise<Result<T>> {
  try {
    const response = await apiCall(path, { headers: { Authorization: `Bearer ${token}` } }, READ_TIMEOUT_MS, priority);
    if (!response) return { status: "unavailable" };

    if (response.status === 401) {
      VERIFIED.delete(tokenKey(token));
      return { status: "expired" };
    }
    if (!response.ok) return { status: "unavailable" };
    vouch(token);

    // Read as text: cursors and match IDs exceed number precision,
    // `readJson` keeps them as strings.
    const envelope = (readJson(await response.text()) ?? {}) as { code?: unknown; data?: unknown };
    // 10407: the relayed Moonton endpoint is temporarily out of service. Any
    // other non-zero code likewise means there is nothing usable.
    if ((typeof envelope.code === "number" && envelope.code !== 0) || envelope.data == null) {
      return { status: "unavailable" };
    }

    return { status: "ok", data: transform(envelope.data) };
  } catch (e) {
    void logError(`authenticated call to arena.rone.dev (${path.split("?")[0]})`, e);
    return { status: "unavailable" };
  }
}

/**
 * Short-lived cache of authenticated responses. A profile visit calls the
 * service about fifteen times — seasons, heroes, matches, then the details of
 * the latest matches.
 */
const MEMORY = new Map<string, { end: number; value: Promise<Result<unknown>> }>();
const MEMORY_MAX = 500;
const UNAVAILABLE_SECONDS = 30;

/** Key of a token in server memory: its hash, never the token itself. */
const tokenKey = (token: string) => createHash("sha256").update(token).digest("base64url");

function remember<T>(
  token: string,
  path: string,
  seconds: number,
  call: () => Promise<Result<T>>,
): Promise<Result<T>> {
  const key = `${tokenKey(token)}${path}`;
  const now = Date.now();
  const known = MEMORY.get(key);
  if (known && known.end > now) return known.value as Promise<Result<T>>;

  const value = call();
  MEMORY.delete(key);
  MEMORY.set(key, { end: now + seconds * 1000, value });
  void value.then((r) => {
    const entry = MEMORY.get(key);
    if (r.status === "ok" || entry?.value !== value) return;
    if (r.status === "expired") MEMORY.delete(key);
    else entry.end = Math.min(entry.end, Date.now() + UNAVAILABLE_SECONDS * 1000);
  });
  // Beyond the cap, the oldest entries are evicted first.
  for (const old of MEMORY.keys()) {
    if (MEMORY.size <= MEMORY_MAX) break;
    MEMORY.delete(old);
  }
  return value;
}

/**
 * A friend's avatar from the path the Moonton service gives (`6422/4/18/x.jpg`):
 * the files live under `dist/face/` on the CDN, the bare path answers 403.
 */
export function friendAvatar(path: string | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return cdnImage(path);
  const clean = path.replace(/^\/+/, "");
  return cdnImage(`https://akmpicture.youngjoygame.com/${clean.startsWith("dist/") ? clean : `dist/face/${clean}`}`);
}

/**
 * The last profile the service gave for a token, kept a few hours in server
 * memory (under the token's hash) so that a short outage of the service — a
 * wave of 429s — still lets the header and the account page name the player,
 * with a note that the live figures are away.
 */
const LAST_PROFILE = new Map<string, { until: number; profile: Profile }>();
const LAST_PROFILE_SECONDS = 6 * 3600;

/**
 * Basic profile: what stays reachable even when stats are down. Kept a
 * minute: the header, the progress sync and the account page each ask for it
 * on the same page view.
 */
export function profile(token: string): Promise<Result<Profile>> {
  return remember(token, "/info", 60, () =>
    authenticated("/info?lang=en", token, (data) => {
      const d = data as Record<string, unknown>;
      return {
        roleId: Number(d.roleId),
        zoneId: Number(d.zoneId),
        name: String(d.name ?? ""),
        level: Number(d.level ?? 0),
        rankCurrent: Number(d.rank_level ?? 0),
        rankMax: Number(d.history_rank_level ?? 0),
        country: String(d.reg_country ?? ""),
        avatar: cdnImage(d.avatar),
      } satisfies Profile;
    }, "high"),
  ).then((result) => {
    const key = tokenKey(token);
    if (result.status === "ok") {
      LAST_PROFILE.delete(key);
      LAST_PROFILE.set(key, { until: Date.now() + LAST_PROFILE_SECONDS * 1000, profile: result.data });
      for (const old of LAST_PROFILE.keys()) {
        if (LAST_PROFILE.size <= MEMORY_MAX) break;
        LAST_PROFILE.delete(old);
      }
    } else if (result.status === "expired") {
      LAST_PROFILE.delete(key);
    }
    return result;
  });
}

/** The last profile the service gave for this token in the past hours, or null. */
export function lastKnownProfile(token: string): Profile | null {
  const known = LAST_PROFILE.get(tokenKey(token));
  return known && known.until > Date.now() ? known.profile : null;
}

/** Overall statistics, over the seasons the service has kept. Often down. */
export function statistics(token: string): Promise<Result<StatsPlayer>> {
  return remember(token, "/stats", 300, () => authenticated("/stats?lang=en", token, readStats));
}

/** Seasons in which the player has matches, from newest to oldest. */
export function seasons(token: string): Promise<Result<number[]>> {
  return remember(token, "/season", 3600, () => authenticated("/season?lang=en", token, seasonsOf));
}

const seasonValid = (s: number) => Number.isInteger(s) && s > 0 && s < 1000;

/** One page of the season's matches, from newest to oldest. */
export function pageMatches(
  token: string,
  season: number,
  cursor: string | null,
  limit = 20,
): Promise<Result<Page<MatchSummary>>> {
  if (!seasonValid(season) || (cursor !== null && !ID.test(cursor))) {
    return Promise.resolve({ status: "unavailable" });
  }
  const request = new URLSearchParams({ sid: String(season), limit: String(limit), lang: "en" });
  if (cursor) request.set("last_cursor", cursor);
  const path = `/matches?${request}`;
  return remember(token, path, 120, () => authenticated(path, token, readMatches));
}

/** Maximum matches read for the season trend: five pages of twenty. */
export const HISTORY_MAX = 100;
/** Maximum pages followed, in case the service returned fewer than twenty matches per page. */
const PAGES_HISTORY_MAX = 10;
/** Past this, the history stops at what has been read: the section must not keep users waiting. */
const HISTORY_BUDGET_MS = 8000;

/** The promise, or null if it did not settle in time. It keeps running without us: its response will land in the cache. */
function inDelay<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const delay = new Promise<null>((r) => {
    timer = setTimeout(() => r(null), ms);
  });
  return Promise.race([promise, delay]).finally(() => clearTimeout(timer));
}

/**
 * Recent matches of the season, pages chained, up to `max`. Each page's cursor
 * comes from the previous one: pages cannot be requested in parallel.
 */
export async function historyMatches(
  token: string,
  season: number,
  max = HISTORY_MAX,
  budget = HISTORY_BUDGET_MS,
): Promise<Result<{ matches: MatchSummary[]; end: boolean }>> {
  if (!seasonValid(season)) return { status: "unavailable" };
  const start = Date.now();
  const views = new Set<string>();
  const matches: MatchSummary[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < PAGES_HISTORY_MAX && matches.length < max; page++) {
    const request = pageMatches(token, season, cursor);
    // The first page is awaited without a limit: without it, there is nothing to show.
    const r = page === 0 ? await request : await inDelay(request, budget - (Date.now() - start));
    if (r === null) break;
    if (r.status !== "ok") {
      if (r.status === "expired" || page === 0) return r;
      break;
    }
    for (const p of r.data.entries) {
      if (views.has(p.id)) continue;
      views.add(p.id);
      matches.push(p);
    }
    // A cursor that does not change would request the same page forever.
    if (!r.data.next || r.data.next === cursor) {
      return { status: "ok", data: { matches: matches.slice(0, max), end: matches.length <= max } };
    }
    cursor = r.data.next;
  }
  return { status: "ok", data: { matches: matches.slice(0, max), end: false } };
}

/** Maximum hero pages followed: far more than the number of heroes in the game. */
const MAX_HERO_PAGES = 5;
const HEROES_PER_PAGE = 30;

/**
 * All heroes played in the season, pages chained. Their sum gives the season
 * summary, which the service does not provide ready-made.
 */
export async function seasonHeroes(
  token: string,
  season: number,
): Promise<Result<{ heroes: FrequentHero[]; full: boolean }>> {
  if (!seasonValid(season)) return { status: "unavailable" };
  const seen = new Set<number>();
  const heroes: FrequentHero[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_HERO_PAGES; page++) {
    const request = new URLSearchParams({ sid: String(season), limit: String(HEROES_PER_PAGE), lang: "en" });
    if (cursor) request.set("last_cursor", cursor);
    const path = `/heroes/frequent?${request}`;
    const r = await remember(token, path, 300, () => authenticated(path, token, readFrequentHeroes));

    if (r.status !== "ok") {
      if (r.status === "expired" || page === 0) return r;
      return { status: "ok", data: { heroes, full: false } };
    }
    for (const h of r.data.entries) {
      if (seen.has(h.hero.hid)) continue;
      seen.add(h.hero.hid);
      heroes.push(h);
    }
    // A cursor that does not change would request the same page forever.
    if (!r.data.next || r.data.next === cursor) {
      return { status: "ok", data: { heroes, full: true } };
    }
    cursor = r.data.next;
  }
  return { status: "ok", data: { heroes, full: false } };
}

/**
 * Match details shared between players: a match is the same for its ten
 * players, so it is asked once, not once per player who opens it. Kept by
 * season and ID, never by token.
 */
const SHARED_MATCHES = new Map<string, { until: number; participants: Participant[] }>();
const SHARED_MATCHES_MAX = 3000;
const SHARED_MATCHES_SECONDS = 24 * 3600;

/**
 * Tokens the service accepted in the last minutes, by hash. The token's
 * claims are read without its signature, which only the service can check:
 * a forged token naming another player must not open the shared copies.
 */
const VERIFIED = new Map<string, number>();
const VERIFIED_SECONDS = 10 * 60;

function vouch(token: string): void {
  const key = tokenKey(token);
  VERIFIED.delete(key);
  VERIFIED.set(key, Date.now() + VERIFIED_SECONDS * 1000);
  for (const old of VERIFIED.keys()) {
    if (VERIFIED.size <= MEMORY_MAX) break;
    VERIFIED.delete(old);
  }
}

const vouched = (token: string) => (VERIFIED.get(tokenKey(token)) ?? 0) > Date.now();

/** True when the player carried by the token is one of the match's participants. */
function playedIn(token: string, participants: Participant[]): boolean {
  const { roleId, zoneId } = identity(token);
  return participants.some((p) => p.roleId === roleId && p.zoneId === zoneId);
}

/**
 * Match details: its participants, teams included. A played match never
 * changes. A copy fetched for another player of the same match is reused, but
 * only for a player who is in it and whose token the service accepted in the
 * last minutes: the shared copy never shows a stranger's match.
 */
export function detailMatch(token: string, season: number, id: string): Promise<Result<Participant[]>> {
  if (!seasonValid(season) || !ID.test(id)) return Promise.resolve({ status: "unavailable" });
  const key = `${season}:${id}`;
  const shared = SHARED_MATCHES.get(key);
  if (shared && shared.until > Date.now() && vouched(token) && playedIn(token, shared.participants)) {
    return Promise.resolve({ status: "ok", data: shared.participants });
  }
  const path = `/matches/${id}?sid=${season}&lang=en`;
  return remember(token, path, 6 * 3600, () => authenticated(path, token, readDetailMatch)).then((r) => {
    if (r.status === "ok" && r.data.length > 0 && playedIn(token, r.data)) {
      SHARED_MATCHES.delete(key);
      SHARED_MATCHES.set(key, { until: Date.now() + SHARED_MATCHES_SECONDS * 1000, participants: r.data });
      for (const old of SHARED_MATCHES.keys()) {
        if (SHARED_MATCHES.size <= SHARED_MATCHES_MAX) break;
        SHARED_MATCHES.delete(old);
      }
    }
    return r;
  });
}

/**
 * Details of several matches, four calls at a time to spare the service.
 * A match whose details are missing is simply absent from the result;
 * an expired session stops everything.
 */
export async function detailsMatches(
  token: string,
  matches: { id: string; season: number }[],
): Promise<Result<Map<string, Participant[]>>> {
  const output = new Map<string, Participant[]>();
  const file = [...matches];
  let expire = false;

  const worker = async () => {
    for (let p = file.shift(); p && !expire; p = file.shift()) {
      const r = await detailMatch(token, p.season, p.id);
      if (r.status === "expired") expire = true;
      else if (r.status === "ok" && r.data.length > 0) output.set(p.id, r.data);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, file.length) }, worker));

  if (expire) return { status: "expired" };
  return output.size > 0 || matches.length === 0 ? { status: "ok", data: output } : { status: "unavailable" };
}

/**
 * The player's friend list. The battle report also exposes friends, but it is
 * offline; this route, on the authentication subsystem, returns names and
 * avatars.
 */
export async function friends(token: string): Promise<Result<Friend[]>> {
  const { roleId, zoneId } = identity(token);
  if (moonton.paused()) return { status: "unavailable" };
  try {
    const response = await fetch(`${MOONTON}/getFriendList`, {
      method: "POST",
      headers: {
        authorization: token,
        "x-token": token,
        "x-actid": X_ACTID,
        "x-appid": X_APPID,
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Origin: "https://www.mobilelegends.com",
        Referer: "https://www.mobilelegends.com/",
        "User-Agent": BROWSER,
      },
      body: new URLSearchParams({
        roleId: String(roleId),
        zoneId: String(zoneId),
      }).toString(),
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      cache: "no-store",
    });
    moonton.record(response.status, response.headers.get("retry-after"));

    if (response.status === 401) return { status: "expired" };
    if (!response.ok) return { status: "unavailable" };

    const envelope = (await response.json()) as {
      code?: number;
      data?: Array<{ sName?: string; sFacePath?: string }>;
    };
    if (envelope.code !== 0 || !Array.isArray(envelope.data)) {
      return { status: "unavailable" };
    }

    const list = envelope.data.map((a) => ({
      name: String(a.sName ?? ""),
      avatar: friendAvatar(a.sFacePath),
    }));
    return { status: "ok", data: list };
  } catch (e) {
    void logError("friends list from Moonton's account service (direct)", e);
    return { status: "unavailable" };
  }
}

/** JWT payload (`Ext` claim), without signature verification. */
function load(token: string): Record<string, unknown> {
  try {
    const p = token.split(".")[1];
    return JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
  } catch {
    return {};
  }
}

/** ID and server carried by the token. */
export function identity(token: string): { roleId: number; zoneId: number } {
  const ext = (load(token).Ext ?? {}) as Record<string, unknown>;
  return { roleId: Number(ext.roleId ?? 0), zoneId: Number(ext.zoneId ?? 0) };
}

/** Reads the JWT `exp` without verifying its signature — only the service knows it. */
export function expiration(token: string): number | null {
  const exp = load(token).exp;
  return typeof exp === "number" ? exp : null;
}
