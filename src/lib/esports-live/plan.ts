import type { BracketMatch, Tournament } from "@/lib/esports";

/** Pure decisions of the live esports refresh; I/O lives in `store.ts` and `refresh.ts`. */

const HOUR = 3_600_000;
const MINUTE = 60_000;

export const HOT_EVERY_MS = 30 * MINUTE;
export const COLD_EVERY_MS = 6 * HOUR;
/** A match is close from this long before its start… */
export const HOT_BEFORE_MS = 3 * HOUR;
/** …until this long after it while it has no winner (a best-of-seven runs long, a page lags). */
export const HOT_AFTER_MS = 8 * HOUR;

/** A reminder goes out this far ahead of the first match of a session… */
export const REMIND_MAX_MS = 70 * MINUTE;
/** …and not later than this before it. */
export const REMIND_MIN_MS = 5 * MINUTE;
export const SESSION_MS = 4 * HOUR;
/** A result found later than this after the match started is no longer news. */
export const RESULT_NEWS_MS = 12 * HOUR;
export const MAX_LISTED = 8;

export const ANNOUNCED_SERIES: readonly Tournament["series"][] = ["m", "msc"];

export interface LiveMatch {
  /** Stable across reads: the stage page, the round and the two teams. */
  key: string;
  teams: [string | null, string | null];
  score: [number, number] | null;
  winner: 1 | 2 | null;
  date: string | null;
  stage: string | null;
  round: string | null;
  kind: string | null;
}

const roundName = (title: string | null) => title?.replace(/\s+Matches$/i, "").trim() || null;

export function liveMatches(t: Pick<Tournament, "stages">): LiveMatch[] {
  const out: LiveMatch[] = [];
  for (const stage of t.stages) {
    for (const bracket of stage.brackets) {
      for (const round of bracket.rounds) {
        const name = roundName(round.title ?? bracket.title);
        for (const m of round.matches as BracketMatch[]) {
          const teams = [m.teams[0] ?? null, m.teams[1] ?? null] as [string | null, string | null];
          out.push({
            key: [stage.page, name ?? "", ...[...teams].map((x) => x ?? "?").sort()].join("|"),
            teams,
            score: m.score,
            winner: m.winner,
            date: m.date,
            stage: stage.title,
            round: name,
            kind: round.label?.kind ?? null,
          });
        }
      }
    }
  }
  return out;
}

/** A day-only date counts from that day's start (UTC). */
const startOf = (date: string) => Date.parse(date.length === 10 ? `${date}T00:00:00Z` : date);
const timed = (m: LiveMatch): m is LiveMatch & { date: string } => Boolean(m.date && m.date.length > 10);
const known = (m: LiveMatch) => Boolean(m.teams[0] && m.teams[1]);

/** At the date's own precision: "2027-01" is the whole month. */
function span(date: string): [number, number] | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const start = Date.parse(`${date}T00:00:00Z`);
    return [start, start + 24 * HOUR];
  }
  const m = /^(\d{4})-(\d{2})$/.exec(date);
  if (m) return [Date.UTC(+m[1], +m[2] - 1, 1), Date.UTC(+m[1], +m[2], 1)];
  return null;
}

/** Margins cover a final played or a page updated late. Without a precise start the schedule is unknown: never live. */
export function isRunning(t: Pick<Tournament, "startDate" | "endDate" | "champion" | "lastMatch">, now: Date): boolean {
  const start = t.startDate ? span(t.startDate) : null;
  if (!start || t.startDate!.length !== 10) return false;
  const end = t.endDate ? span(t.endDate) : null;
  const time = now.getTime();
  if (time < start[0] - 24 * HOUR) return false;
  if (end && time > end[1] + 48 * HOUR) return false;
  if (!end && time > start[0] + 60 * 24 * HOUR) return false;
  if (t.champion && t.lastMatch && time > startOf(t.lastMatch) + HOT_AFTER_MS) return false;
  return true;
}

export function hasCloseMatch(t: Pick<Tournament, "stages">, now: Date): boolean {
  const time = now.getTime();
  return liveMatches(t).some((m) => {
    if (m.winner || !m.date) return false;
    if (!timed(m)) {
      const [first, last] = span(m.date)!;
      return time >= first && time < last;
    }
    const start = startOf(m.date);
    return start - time <= HOT_BEFORE_MS && time - start <= HOT_AFTER_MS;
  });
}

export function nextReadIn(t: Pick<Tournament, "stages">, now: Date): number {
  if (hasCloseMatch(t, now)) return HOT_EVERY_MS;
  const time = now.getTime();
  const next = liveMatches(t)
    .filter((m) => !m.winner && m.date && startOf(m.date) > time)
    .map((m) => startOf(m.date!))
    .sort((a, b) => a - b)[0];
  const untilClose = next === undefined ? COLD_EVERY_MS : next - HOT_BEFORE_MS - time;
  return Math.max(HOT_EVERY_MS, Math.min(COLD_EVERY_MS, untilClose));
}

export const backoff = (failures: number) => Math.min(COLD_EVERY_MS, HOT_EVERY_MS * 2 ** Math.max(0, failures - 1));

export interface LiveRow {
  slug: string;
  tournament: Tournament | null;
  sourceAt: Date | null;
}

export const sourceTime = (t: Pick<Tournament, "sources">) =>
  t.sources.reduce((latest, s) => Math.max(latest, Date.parse(s.revision) || 0), 0);

/**
 * Live reads win only while newer than the built data. `current` stays the sync's: the live read cannot compare
 * editions.
 */
export function mergeLive(baked: Tournament[], rows: LiveRow[]): Tournament[] {
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return baked.map((t) => {
    const row = bySlug.get(t.slug);
    if (!row?.tournament || !row.sourceAt || row.tournament.slug !== t.slug) return t;
    if (row.sourceAt.getTime() <= sourceTime(t)) return t;
    return { ...row.tournament, current: t.current };
  });
}

export interface Announced {
  remindedUntil?: string | null;
  /** Keys of series whose result the bot knows (posted, or too old to be). */
  results?: string[];
}

export interface MatchLine {
  teams: [string, string];
  at: string | null;
  score: [number, number] | null;
  winner: 1 | 2 | null;
  stage: string | null;
  round: string | null;
}

export interface LiveCandidate {
  type: "esports";
  key: string;
  payload: {
    kind: "reminder" | "results";
    slug: string;
    name: string;
    url: string;
    matches: MatchLine[];
    /** A reminder after the start is noise. */
    expiresAt: string;
    more: number;
  };
}

const line = (m: LiveMatch): MatchLine => ({
  teams: [m.teams[0]!, m.teams[1]!],
  at: m.date,
  score: m.score,
  winner: m.winner,
  stage: m.stage,
  round: m.round,
});

function digest(keys: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of keys.sort().join("\n")) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}

/**
 * One reminder per session and one results post per read at most. A result found long after its
 * match is remembered without a post, so the first read of a running tournament does not post its history.
 */
export function planAnnouncements(
  t: Pick<Tournament, "slug" | "name" | "series" | "stages" | "champion">,
  announced: Announced,
  now: Date,
): { candidates: LiveCandidate[]; announced: Announced } {
  if (!ANNOUNCED_SERIES.includes(t.series)) return { candidates: [], announced };
  const time = now.getTime();
  const matches = liveMatches(t);
  const url = `/esports/${t.slug}`;
  const candidates: LiveCandidate[] = [];
  const next: Announced = { remindedUntil: announced.remindedUntil ?? null, results: [...(announced.results ?? [])] };

  const until = next.remindedUntil ? Date.parse(next.remindedUntil) : -Infinity;
  const upcoming = matches
    .filter((m) => timed(m) && !m.winner && known(m) && startOf(m.date!) > until)
    .sort((a, b) => startOf(a.date!) - startOf(b.date!));
  const first = upcoming[0];
  if (first) {
    const start = startOf(first.date!);
    if (start - time <= REMIND_MAX_MS && start - time >= REMIND_MIN_MS) {
      const session = upcoming.filter((m) => startOf(m.date!) - start <= SESSION_MS);
      candidates.push({
        type: "esports",
        key: `${t.slug}:reminder:${first.date}`.slice(0, 120),
        payload: {
          kind: "reminder",
          slug: t.slug,
          name: t.name,
          url,
          matches: session.slice(0, MAX_LISTED).map(line),
          expiresAt: first.date!,
          more: Math.max(0, session.length - MAX_LISTED),
        },
      });
      next.remindedUntil = new Date(start + SESSION_MS).toISOString();
    } else if (start - time < REMIND_MIN_MS) {
      // Too late (the site was down): this session goes without.
      next.remindedUntil = new Date(start + SESSION_MS).toISOString();
    }
  }

  const seen = new Set(next.results);
  const finished = matches.filter((m) => m.winner && known(m) && !seen.has(m.key));
  const news = finished.filter((m) => {
    if (!m.date || time - startOf(m.date) > RESULT_NEWS_MS) return false;
    return !(t.champion && m.kind === "grandFinal");
  });
  if (news.length) {
    news.sort((a, b) => startOf(b.date!) - startOf(a.date!));
    candidates.push({
      type: "esports",
      key: `${t.slug}:results:${digest(news.map((m) => m.key))}`.slice(0, 120),
      payload: {
        kind: "results",
        slug: t.slug,
        name: t.name,
        url,
        matches: news.slice(0, MAX_LISTED).map(line),
        expiresAt: new Date(time + RESULT_NEWS_MS).toISOString(),
        more: Math.max(0, news.length - MAX_LISTED),
      },
    });
  }
  next.results = [...seen, ...finished.map((m) => m.key)];
  return { candidates, announced: next };
}

export function expired(payload: unknown, now: Date): boolean {
  const at = (payload as { expiresAt?: unknown } | null)?.expiresAt;
  return typeof at === "string" && Date.parse(at) < now.getTime();
}
