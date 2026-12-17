import generatedEvolution from "@/data/game/evolution.json";
import type { MeasuredRank } from "./measured-ranks";

/** Only the hero page reads this: the file stays out of pages that do not need it. */

export interface SeriesRate {
  start: string;
  winRate: (number | null)[];
  banRate: (number | null)[];
  pickRate: (number | null)[];
  /** Days before are interpolated from weekly averages: a computation needing measurements must ignore them. */
  measuredSince?: string;
}

/** Older weeks are stored as averages (see compactHistory, scripts/measures.mjs); `weeks.start` is a Monday. */
export interface HistoryStored extends SeriesRate {
  weeks?: SeriesRate;
}

export interface BucketDuration {
  from: number;
  to: number | null;
  winRate: number;
}

interface Evolution {
  trends: Record<string, Partial<Record<MeasuredRank, SeriesRate>>>;
  duration: Record<string, Partial<Record<MeasuredRank, BucketDuration[]>>>;
  history: Record<string, HistoryStored>;
}

const E = generatedEvolution as unknown as Evolution;

const DAY = 86400000;
const numberDay = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY);
const dateOfDay = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
const MEASURES = ["winRate", "banRate", "pickRate"] as const;

/** Weekly averages sit on their Thursday, days between are interpolated; nothing is extrapolated before the first. */
export function spreadHistory(stored: HistoryStored): SeriesRate {
  const { weeks, ...daily } = stored;
  if (!weeks?.winRate.length) return daily;
  const monday = numberDay(weeks.start);
  const first = monday + 3;
  const days = numberDay(daily.start) - first;
  if (days <= 0) return daily;

  const series: SeriesRate = {
    start: dateOfDay(first),
    winRate: [],
    banRate: [],
    pickRate: [],
    measuredSince: daily.start,
  };
  for (const m of MEASURES) {
    const known = weeks[m].flatMap((v, k) => (v === null ? [] : [[monday + 7 * k + 3, v] as const]));
    const k = daily[m].findIndex((v) => v !== null);
    if (k >= 0) known.push([first + days + k, daily[m][k]!]);

    let i = 0;
    const before = Array.from({ length: days }, (_, d): number | null => {
      const day = first + d;
      while (i < known.length - 1 && known[i + 1][0] <= day) i += 1;
      const [j0, v0] = known[i] ?? [];
      const [j1, v1] = known[i + 1] ?? [];
      if (j0 === undefined || day < j0) return null;
      if (day === j0 || j1 === undefined) return day === j0 ? v0! : null;
      return Math.round((v0! + ((v1! - v0!) * (day - j0)) / (j1 - j0)) * 100) / 100;
    });
    series[m] = [...before, ...daily[m]];
  }
  return series;
}

export const trendsOf = (slug: string) => E.trends[slug] ?? {};
export const durationOf = (slug: string) => E.duration[slug] ?? {};
export const historyOf = (slug: string): SeriesRate | null =>
  E.history[slug] ? spreadHistory(E.history[slug]) : null;

/** The API only serves thirty days: everything before is kept by the site. */
export function historyStart(): string | null {
  let first: string | null = null;
  for (const slug of Object.keys(E.history)) {
    const start = historyOf(slug)?.start;
    if (start && (!first || start < first)) first = start;
  }
  return first;
}
