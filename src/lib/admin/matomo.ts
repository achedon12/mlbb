import { z } from "zod";
import { site } from "@/lib/site";
import { cachedReport, matomoBulk, MatomoError, type Query, type Report } from "./matomo-client";
import type { Point, SitePeriod } from "./period";

/**
 * The Matomo reports the site's admin panel shows, read and checked: every
 * answer goes through a schema, and a report Matomo could not make (or made
 * in an unknown shape) is null, so that its block says so while the others
 * stand.
 *
 * Rates are computed here from the counts (bounces / visits…), not read: the
 * formatted percentages depend on the instance's settings, and cannot be
 * added up over days.
 */

const PERIOD_TTL = 10 * 60_000;
const LIVE_TTL = 30_000;

// ── Reading ──────────────────────────────────────────────────────────

/** Matomo writes some numbers as text, and leaves out the zero ones. */
const count = z
  .union([z.number(), z.string().regex(/^\d+(\.\d+)?$/).transform(Number)])
  .pipe(z.number().min(0))
  .default(0);
const label = z.union([z.string(), z.number()]).transform((v) => String(v).slice(0, 300));

/** Null when the part is missing or is not what is expected. */
function read<S extends z.ZodType>(raw: unknown, schema: S): z.infer<S> | null {
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** A report per day: an object by date, whose empty days are `[]`. */
const perDay = <S extends z.ZodObject>(row: S) =>
  z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.union([row, z.array(z.unknown()).length(0).transform(() => null)]));

const summaryRow = z.object({ nb_visits: count, nb_uniq_visitors: count, nb_actions: count, bounce_count: count, sum_visit_length: count });
const returningRow = z.object({ nb_visits_returning: count });

export interface Traffic {
  visits: number;
  /** Visitors of an average day: Matomo does not tell the same visitor apart over a period of days. */
  dailyVisitors: number;
  actions: number;
  actionsPerVisit: number;
  bounceRate: number;
  /** Seconds. */
  averageTime: number;
  /** Null when the frequency report could not be read. */
  returning: number | null;
}

type Day = z.infer<typeof summaryRow>;

/** The days from `from` to `to`, summed. */
export function sumTraffic(days: Record<string, Day | null>, returning: Record<string, { nb_visits_returning: number } | null> | null, from: string, to: string, length: number): Traffic {
  const inside = ([day]: [string, unknown]) => day >= from && day <= to;
  const total = { visits: 0, visitors: 0, actions: 0, bounces: 0, time: 0 };
  for (const [, d] of Object.entries(days).filter(inside)) {
    if (!d) continue;
    total.visits += d.nb_visits;
    total.visitors += d.nb_uniq_visitors;
    total.actions += d.nb_actions;
    total.bounces += d.bounce_count;
    total.time += d.sum_visit_length;
  }
  const per = (n: number) => (total.visits ? n / total.visits : 0);
  return {
    visits: total.visits,
    dailyVisitors: total.visitors / length,
    actions: total.actions,
    actionsPerVisit: per(total.actions),
    bounceRate: per(total.bounces),
    averageTime: per(total.time),
    returning: returning && Object.entries(returning).filter(inside).reduce((n, [, d]) => n + (d?.nb_visits_returning ?? 0), 0),
  };
}

const daysOf = (p: SitePeriod) => ({ period: "day", date: `${p.previousFrom},${p.to}` });
const rangeOf = (p: SitePeriod) => ({ period: "range", date: `${p.from},${p.to}` });
const previousRangeOf = (p: SitePeriod) => ({ period: "range", date: `${p.previousFrom},${p.previousTo}` });
const keyOf = (name: string, p: SitePeriod) => `${name}:${p.from}:${p.to}`;

export interface TrafficReport {
  current: Traffic;
  previous: Traffic;
  /** Visits a day, first-time and returning apart when known. */
  days: Point[];
}

export function trafficReport(p: SitePeriod): Promise<Report<TrafficReport>> {
  return cachedReport(keyOf("traffic", p), PERIOD_TTL, async () => {
    const [rawDays, rawReturning] = await matomoBulk("site", [
      { method: "VisitsSummary.get", ...daysOf(p) },
      { method: "VisitFrequency.get", ...daysOf(p) },
    ]);
    const days = read(rawDays, perDay(summaryRow));
    if (!days) throw new MatomoError("unreadable");
    const returning = read(rawReturning, perDay(returningRow));
    return {
      current: sumTraffic(days, returning, p.from, p.to, p.days),
      previous: sumTraffic(days, returning, p.previousFrom, p.previousTo, p.days),
      days: p.keys.map((key): Point => {
        const visits = days[key]?.nb_visits ?? 0;
        if (!returning) return { key, values: { visits } };
        const back = Math.min(visits, returning[key]?.nb_visits_returning ?? 0);
        return { key, values: { new: visits - back, returning: back } };
      }),
    };
  });
}

// ── Where visits come from ───────────────────────────────────────────

export interface Row {
  /** Stable name: Matomo's label, or a code (country, channel, device). */
  id: string;
  visits: number;
  /** Null when the period before could not be read. */
  previous: number | null;
}

const visitRows = z.array(z.object({ label, nb_visits: count, code: z.string().max(8).optional(), referrer_type: z.union([z.string(), z.number()]).optional() }));
type VisitRow = z.infer<typeof visitRows>[number];

/** Rows with their count of the period before, the most visited first. */
export function compareRows(now: VisitRow[] | null, before: VisitRow[] | null, idOf: (row: VisitRow) => string): Row[] | null {
  if (!now) return null;
  const fold = (rows: VisitRow[]) => {
    const byId = new Map<string, number>();
    for (const row of rows) byId.set(idOf(row), (byId.get(idOf(row)) ?? 0) + row.nb_visits);
    return byId;
  };
  const old = before && fold(before);
  return [...fold(now)].map(([id, visits]) => ({ id, visits, previous: old ? (old.get(id) ?? 0) : null })).sort((a, b) => b.visits - a.visits);
}

/** Matomo's referrer type numbers. */
const CHANNELS: Record<string, string> = { 1: "direct", 2: "search", 3: "website", 6: "campaign", 7: "social" };
/** Matomo's device type names, folded into the ones worth telling apart. */
const DEVICES: Record<string, string> = { smartphone: "phone", phablet: "phone", "feature phone": "phone", desktop: "desktop", tablet: "tablet" };

export interface SourcesReport {
  channels: Row[] | null;
  referrers: Row[] | null;
  countries: Row[] | null;
  devices: Row[] | null;
  browsers: Row[] | null;
}

export function sourcesReport(p: SitePeriod): Promise<Report<SourcesReport>> {
  return cachedReport(keyOf("sources", p), PERIOD_TTL, async () => {
    const both = (method: Query["method"], limit: number): Query[] => [
      { method, ...rangeOf(p), filter_limit: limit },
      // Longer: a row that has just entered the top was further down before.
      { method, ...previousRangeOf(p), filter_limit: limit * 5 },
    ];
    const raw = await matomoBulk("site", [
      ...both("Referrers.getReferrerType", 20),
      ...both("Referrers.getAll", 12),
      ...both("UserCountry.getCountry", 12),
      ...both("DevicesDetection.getType", 20),
      ...both("DevicesDetection.getBrowsers", 8),
    ]);
    const pair = (i: number, idOf: (row: VisitRow) => string) => compareRows(read(raw[i * 2], visitRows), read(raw[i * 2 + 1], visitRows), idOf);
    return {
      channels: pair(0, (r) => CHANNELS[String(r.referrer_type)] ?? r.label),
      referrers: pair(1, (r) => r.label),
      countries: pair(2, (r) => (r.code ?? "xx").toLowerCase()),
      devices: pair(3, (r) => DEVICES[r.label.toLowerCase()] ?? "other"),
      browsers: pair(4, (r) => r.label),
    };
  });
}

// ── Pages ────────────────────────────────────────────────────────────

const pageRow = z.object({ label, url: z.string().max(2_000).optional(), nb_visits: count, nb_hits: count, exit_nb_visits: count, sum_time_spent: count });
const entryRow = z.object({ label, url: z.string().max(2_000).optional(), entry_nb_visits: count, entry_bounce_count: count });
const keywordRow = z.object({ label, nb_visits: count, nb_hits: count });

/** The path of a page of this site; Matomo's own label for anything else. */
export function pagePath(row: { label: string; url?: string }): string {
  try {
    const url = new URL(row.url ?? "");
    if (url.host === new URL(site.url).host) return decodeURI(url.pathname);
  } catch {
    // No address, or one that does not decode: the label.
  }
  return row.label.startsWith("/") ? row.label : `/${row.label}`;
}

export interface PagesReport {
  top: { path: string; visits: number; views: number; exitRate: number; averageTime: number }[] | null;
  entries: { path: string; entries: number; bounceRate: number }[] | null;
  searches: { term: string; searches: number }[] | null;
  emptySearches: { term: string; searches: number }[] | null;
}

export function pagesReport(p: SitePeriod): Promise<Report<PagesReport>> {
  return cachedReport(keyOf("pages", p), PERIOD_TTL, async () => {
    const list = (method: Query["method"], limit: number): Query => ({ method, ...rangeOf(p), filter_limit: limit });
    const [top, entries, searches, empty] = await matomoBulk("site", [
      { ...list("Actions.getPageUrls", 25), flat: 1 },
      { ...list("Actions.getEntryPageUrls", 25), flat: 1 },
      list("Actions.getSiteSearchKeywords", 15),
      list("Actions.getSiteSearchNoResultKeywords", 15),
    ]);
    const terms = (raw: unknown) => read(raw, z.array(keywordRow))?.map((r) => ({ term: r.label, searches: r.nb_hits || r.nb_visits })) ?? null;
    return {
      top:
        read(top, z.array(pageRow))?.map((r) => ({
          path: pagePath(r),
          visits: r.nb_visits,
          views: r.nb_hits,
          exitRate: r.nb_visits ? Math.min(1, r.exit_nb_visits / r.nb_visits) : 0,
          averageTime: r.nb_hits ? r.sum_time_spent / r.nb_hits : 0,
        })) ?? null,
      entries:
        read(entries, z.array(entryRow))?.map((r) => ({
          path: pagePath(r),
          entries: r.entry_nb_visits,
          bounceRate: r.entry_nb_visits ? Math.min(1, r.entry_bounce_count / r.entry_nb_visits) : 0,
        })) ?? null,
      searches: terms(searches),
      emptySearches: terms(empty),
    };
  });
}

// ── Events and goals ─────────────────────────────────────────────────

const eventRow = z.object({ label, nb_events: count, subtable: z.array(z.object({ label, nb_events: count })).default([]) });
const goalList = z.union([
  z.array(z.object({ idgoal: count, name: label })),
  // Keyed by goal id, on older versions.
  z.record(z.string(), z.object({ idgoal: count, name: label })).transform((goals) => Object.values(goals)),
]);
const goalFigures = z.union([z.object({ nb_conversions: count }), z.array(z.unknown()).length(0).transform(() => ({ nb_conversions: 0 }))]);

export interface EventsReport {
  categories: { id: string; events: number; previous: number | null; actions: { id: string; events: number }[] }[] | null;
  goals: { id: number; name: string; conversions: number | null; previous: number | null }[] | null;
}

/** Where the daily games and the quiz file their plays (`trackEvent` in their components). */
export const GAME_CATEGORIES = ["Daily game", "MLBBdle", "Quiz"];

export function eventsReport(p: SitePeriod): Promise<Report<EventsReport>> {
  return cachedReport(keyOf("events", p), PERIOD_TTL, async () => {
    const [rawNow, rawBefore, rawGoals] = await matomoBulk("site", [
      { method: "Events.getCategory", ...rangeOf(p), secondaryDimension: "eventAction", expanded: 1, filter_limit: 50 },
      { method: "Events.getCategory", ...previousRangeOf(p), filter_limit: 100 },
      { method: "Goals.getGoals", filter_limit: -1 },
    ]);
    const now = read(rawNow, z.array(eventRow));
    const before = read(rawBefore, z.array(eventRow));
    const old = before && new Map(before.map((r) => [r.label, r.nb_events]));
    const known = read(rawGoals, goalList)?.slice(0, 40) ?? null;
    const figures = known?.length
      ? await matomoBulk(
          "site",
          known.flatMap((g) => [
            { method: "Goals.get", idGoal: g.idgoal, ...rangeOf(p) },
            { method: "Goals.get", idGoal: g.idgoal, ...previousRangeOf(p) },
          ]),
          // The events stand without the goals' figures.
        ).catch((): unknown[] => [])
      : [];
    const conversions = (i: number) => read(figures[i], goalFigures)?.nb_conversions ?? null;
    return {
      categories:
        now?.map((r) => ({
          id: r.label,
          events: r.nb_events,
          previous: old ? (old.get(r.label) ?? 0) : null,
          actions: r.subtable.map((a) => ({ id: a.label, events: a.nb_events })).sort((a, b) => b.events - a.events),
        })) ?? null,
      goals: known?.map((g, i) => ({ id: g.idgoal, name: g.name, conversions: conversions(i * 2), previous: conversions(i * 2 + 1) })) ?? null,
    };
  });
}

// ── Public API ───────────────────────────────────────────────────────

const viewsRow = z.object({ nb_pageviews: count });

export interface ApiReport {
  calls: { current: number; previous: number };
  days: Point[];
  endpoints: { id: string; calls: number; errors: number }[] | null;
  statuses: { id: string; calls: number }[] | null;
}

/**
 * Calls of the public API, from the Matomo site that counts them
 * (`api-tracking.ts`): each call is one page view, and one event whose
 * action is the endpoint and whose name is the status.
 */
export function apiReport(p: SitePeriod): Promise<Report<ApiReport>> {
  return cachedReport(keyOf("api", p), PERIOD_TTL, async () => {
    const [rawDays, rawEvents] = await matomoBulk("api", [
      { method: "Actions.get", ...daysOf(p) },
      { method: "Events.getAction", ...rangeOf(p), secondaryDimension: "eventName", expanded: 1, filter_limit: 50 },
    ]);
    const days = read(rawDays, perDay(viewsRow));
    if (!days) throw new MatomoError("unreadable");
    const sum = (from: string, to: string) =>
      Object.entries(days).reduce((n, [day, d]) => (day >= from && day <= to ? n + (d?.nb_pageviews ?? 0) : n), 0);
    const rows = read(rawEvents, z.array(eventRow));
    const statuses = new Map<string, number>();
    for (const row of rows ?? []) for (const s of row.subtable) statuses.set(s.label, (statuses.get(s.label) ?? 0) + s.nb_events);
    return {
      calls: { current: sum(p.from, p.to), previous: sum(p.previousFrom, p.previousTo) },
      days: p.keys.map((key) => ({ key, values: { calls: days[key]?.nb_pageviews ?? 0 } })),
      endpoints:
        rows?.map((r) => ({
          id: r.label,
          calls: r.nb_events,
          errors: r.subtable.filter((s) => /^[45]\d\d$/.test(s.label)).reduce((n, s) => n + s.nb_events, 0),
        })) ?? null,
      statuses: rows && [...statuses].map(([id, calls]) => ({ id, calls })).sort((a, b) => b.calls - a.calls),
    };
  });
}

// ── Now ──────────────────────────────────────────────────────────────

const counters = z.array(z.object({ visitors: count, actions: count })).length(1);
const today = z.union([z.object({ nb_visits: count }), z.array(z.unknown()).length(0).transform(() => ({ nb_visits: 0 }))]);

export interface LiveReport {
  visitors: number;
  actions: number;
  /** Visits since midnight, in Matomo's time zone; null when not read. */
  visitsToday: number | null;
}

/** The last 30 minutes: counts only, never the visit log (which lists addresses). */
export function liveReport(): Promise<Report<LiveReport>> {
  return cachedReport("live", LIVE_TTL, async () => {
    const [rawNow, rawToday] = await matomoBulk("site", [
      { method: "Live.getCounters", lastMinutes: 30 },
      { method: "VisitsSummary.get", period: "day", date: "today" },
    ]);
    const now = read(rawNow, counters);
    if (!now) throw new MatomoError("unreadable");
    return { ...now[0], visitsToday: read(rawToday, today)?.nb_visits ?? null };
  });
}
