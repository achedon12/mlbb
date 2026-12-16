/**
 * Periods of the site's admin panel: whole UTC days, ending yesterday, each
 * compared with the same number of days just before. Today is left out of
 * both (a day half gone would always look like a drop); what is going on now
 * has its own block. Whole weeks, so that both sides hold the same weekdays.
 */
export const SITE_WINDOWS = { "7d": 7, "28d": 28, "13w": 91 } as const;
export type SiteWindow = keyof typeof SITE_WINDOWS;
/** Own keys only: `in` also accepts "toString". */
export const isSiteWindow = (w: unknown): w is SiteWindow => typeof w === "string" && Object.hasOwn(SITE_WINDOWS, w);

const DAY_MS = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export interface SitePeriod {
  window: SiteWindow;
  days: number;
  /** First and last day, YYYY-MM-DD, both included. */
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  /** The same bounds as instants: `since` included, `until` (today, 00:00 UTC) not. */
  previousSince: Date;
  since: Date;
  until: Date;
  /** Every day of the period, oldest first. */
  keys: string[];
}

export function sitePeriod(window: SiteWindow, now: Date): SitePeriod {
  const days = SITE_WINDOWS[window];
  const until = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  const since = until - days * DAY_MS;
  const previous = since - days * DAY_MS;
  return {
    window,
    days,
    from: iso(since),
    to: iso(until - DAY_MS),
    previousFrom: iso(previous),
    previousTo: iso(since - DAY_MS),
    previousSince: new Date(previous),
    since: new Date(since),
    until: new Date(until),
    keys: Array.from({ length: days }, (_, i) => iso(since + i * DAY_MS)),
  };
}

/** A point of a chart: one day, or the seven days starting at `key`. */
export interface Point {
  key: string;
  values: Record<string, number>;
}

/**
 * The columns of a chart: one a day, or one a week past a month (91 columns
 * would be a pixel wide on a phone). The days missing from `rows` count zero.
 */
export function chartPoints(rows: Point[], period: Pick<SitePeriod, "keys">): Point[] {
  const byKey = new Map(rows.map((r) => [r.key, r.values]));
  const step = period.keys.length > 31 ? 7 : 1;
  const out: Point[] = [];
  for (let i = 0; i < period.keys.length; i += step) {
    const values: Record<string, number> = {};
    for (const key of period.keys.slice(i, i + step)) {
      for (const [name, n] of Object.entries(byKey.get(key) ?? {})) values[name] = (values[name] ?? 0) + n;
    }
    out.push({ key: period.keys[i], values });
  }
  return out;
}

/** How many of these dates fall in the period, and in the one before. */
export function countIn(dates: Iterable<string | number | Date>, p: Pick<SitePeriod, "previousSince" | "since" | "until">) {
  const out = { current: 0, previous: 0 };
  for (const date of dates) {
    const t = new Date(date).getTime();
    if (t >= p.since.getTime() && t < p.until.getTime()) out.current += 1;
    else if (t >= p.previousSince.getTime() && t < p.since.getTime()) out.previous += 1;
  }
  return out;
}
