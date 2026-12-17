import type { BracketMatch, Tournament } from "@/lib/esports";

/**
 * The live esports refresh, as pure decisions over a tournament's data: is it
 * running, when to read it again, which data the pages show, and what the
 * Discord bot announces. No database and no network here (see `store.ts` and
 * `refresh.ts`): everything is tested with plain values.
 */

const HOUR = 3_600_000;
const MINUTE = 60_000;

/** Read every half hour while a match is close; never more often. */
export const HOT_EVERY_MS = 30 * MINUTE;
/** Between match days, a read every six hours catches a new schedule. */
export const COLD_EVERY_MS = 6 * HOUR;
/** A match is close from this long before its start… */
export const HOT_BEFORE_MS = 3 * HOUR;
/** …until this long after it, while it has no winner (a best-of-seven runs long, a page lags). */
export const HOT_AFTER_MS = 8 * HOUR;

/** A reminder goes out this far ahead of the first match of a session… */
export const REMIND_MAX_MS = 70 * MINUTE;
/** …and not later than this before it. */
export const REMIND_MIN_MS = 5 * MINUTE;
/** Matches starting within this span of the first one share its reminder. */
export const SESSION_MS = 4 * HOUR;
/** A result found later than this after the match started is no longer news. */
export const RESULT_NEWS_MS = 12 * HOUR;
/** At most this many matches listed in one post. */
export const MAX_LISTED = 8;

/** Series whose matches the bot announces one by one: the international events. */
export const ANNOUNCED_SERIES: readonly Tournament["series"][] = ["m", "msc"];

// ─────────────────────────────────────────────────────────────
// Matches
// ─────────────────────────────────────────────────────────────

export interface LiveMatch {
  /** Stable across reads: the stage page, the round and the two teams. */
  key: string;
  teams: [string | null, string | null];
  score: [number, number] | null;
  winner: 1 | 2 | null;
  date: string | null;
  /** As the source writes them ("Swiss Stage", "Round 3 High", "Upper Bracket Final"). */
  stage: string | null;
  round: string | null;
  /** Kind of the round's label, when the source names one (a grand final). */
  kind: string | null;
}

/** "Round 1 Matches" → "Round 1": the word Liquipedia adds to every match list. */
const roundName = (title: string | null) => title?.replace(/\s+Matches$/i, "").trim() || null;

/** Every match of a tournament, in page order. */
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

/** Start of a match, in ms: a day-only date counts from that day's start (UTC). */
const startOf = (date: string) => Date.parse(date.length === 10 ? `${date}T00:00:00Z` : date);
const timed = (m: LiveMatch): m is LiveMatch & { date: string } => Boolean(m.date && m.date.length > 10);
const known = (m: LiveMatch) => Boolean(m.teams[0] && m.teams[1]);

// ─────────────────────────────────────────────────────────────
// When to read
// ─────────────────────────────────────────────────────────────

/** First and last instant of a source date, at its own precision ("2027-01" is the whole month). */
function span(date: string): [number, number] | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const start = Date.parse(`${date}T00:00:00Z`);
    return [start, start + 24 * HOUR];
  }
  const m = /^(\d{4})-(\d{2})$/.exec(date);
  if (m) return [Date.UTC(+m[1], +m[2] - 1, 1), Date.UTC(+m[1], +m[2], 1)];
  return null;
}

/**
 * Running: from the day before its start to two days after its end (a final
 * played late, a page updated late), and not crowned for more than a few
 * hours. A tournament without a precise start is never read live: its
 * schedule is not known yet.
 */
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

/** A match about to start or under way: the reason for a read every half hour. */
export function hasCloseMatch(t: Pick<Tournament, "stages">, now: Date): boolean {
  const time = now.getTime();
  return liveMatches(t).some((m) => {
    if (m.winner || !m.date) return false;
    if (!timed(m)) {
      // A match dated to the day only: close all that day.
      const [first, last] = span(m.date)!;
      return time >= first && time < last;
    }
    const start = startOf(m.date);
    return start - time <= HOT_BEFORE_MS && time - start <= HOT_AFTER_MS;
  });
}

/**
 * How long until the next read: half an hour while a match is close; else
 * six hours, or less so that the next read lands as the next match gets
 * close; never under half an hour.
 */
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

/** After `failures` failed reads in a row: half an hour, doubled each time, six hours at most. */
export const backoff = (failures: number) => Math.min(COLD_EVERY_MS, HOT_EVERY_MS * 2 ** Math.max(0, failures - 1));

// ─────────────────────────────────────────────────────────────
// What the pages show
// ─────────────────────────────────────────────────────────────

export interface LiveRow {
  slug: string;
  tournament: Tournament | null;
  sourceAt: Date | null;
}

/** Date of the most recent source page of a tournament, in ms; 0 without any. */
export const sourceTime = (t: Pick<Tournament, "sources">) =>
  t.sources.reduce((latest, s) => Math.max(latest, Date.parse(s.revision) || 0), 0);

/**
 * The published list with each live read laid over its entry, when the live
 * read saw newer source pages than the data the site was built with. Once
 * the daily sync catches up, the built data wins again. The `current` flag
 * stays the sync's (it compares editions of a series, the live read does
 * not).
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

// ─────────────────────────────────────────────────────────────
// What the bot announces
// ─────────────────────────────────────────────────────────────

/** What was already announced for a tournament, kept with its live data. */
export interface Announced {
  /** No reminder for a match starting at or before this (ISO): its session was announced. */
  remindedUntil?: string | null;
  /** Keys of the series whose result is known to the bot (posted, or too old to be). */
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
    /** Not delivered past this (ISO): a reminder after the start is noise. */
    expiresAt: string;
    /** How many more matches the post leaves out. */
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

/** A short, stable digest of a list of keys, for an announcement key. */
function digest(keys: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of keys.sort().join("\n")) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}

/**
 * The posts a read brings, and what to remember:
 *
 * - a reminder when the first match of a session starts in an hour or so,
 *   listing every match of the next four hours whose teams are known; the
 *   matches of that session never get a second one;
 * - the results of the series finished since the last read, in one post; a
 *   result found more than twelve hours after its match started is
 *   remembered without a post (the first read of a tournament already under
 *   way does not post its whole history), and so is a grand final once the
 *   tournament has its champion (the champion post says it).
 *
 * At most a handful of posts a day: one per session, one per read with new
 * results (a read every half hour at most).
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

  // Reminder.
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
      // Too late for this one (the site was down): its session goes without.
      next.remindedUntil = new Date(start + SESSION_MS).toISOString();
    }
  }

  // Results.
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

/** Whether a stored announcement is past its delivery deadline. */
export function expired(payload: unknown, now: Date): boolean {
  const at = (payload as { expiresAt?: unknown } | null)?.expiresAt;
  return typeof at === "string" && Date.parse(at) < now.getTime();
}
