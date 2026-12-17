import type { SeriesRate } from "@/lib/evolution";
import { rankPredictors, type ScoredPrediction, type Standing } from "@/lib/predictions/logic";
import { shiftDay } from "@/lib/quiz";
import { rankWeek, type WeeklyEntry, type WeeklyRow } from "./weekly";

export const RECAP_TOP = 3;

/** The bot uses the same key. */
export const recapKey = (guildId: string, week: string) => `recap:${guildId}:${week}`;

export function recordedMembers(data: unknown): number | null {
  const members = data && typeof data === "object" ? (data as { members?: unknown }).members : undefined;
  return typeof members === "number" && Number.isSafeInteger(members) && members >= 0 ? members : null;
}

export function recapLeaders(rows: WeeklyRow[], monday: string): WeeklyEntry[] {
  return rankWeek(rows, monday, RECAP_TOP).filter((e) => e.points > 0);
}

export function recapPredictors(predictions: ScoredPrediction[]): Standing[] {
  return rankPredictors(predictions)
    .filter((s) => s.points > 0)
    .slice(0, RECAP_TOP);
}

export interface RecapHero {
  slug: string;
  name: string;
  pickRate: number;
}

/** Null when the week has no measure. */
export function mostPickedHero(
  trends: Record<string, Partial<Record<string, SeriesRate>>>,
  names: Record<string, string>,
  monday: string,
): RecapHero | null {
  const days = new Set(Array.from({ length: 7 }, (_, i) => shiftDay(monday, i)));
  let best: RecapHero | null = null;
  for (const [slug, ranks] of Object.entries(trends)) {
    const series = ranks.all;
    if (!series || !names[slug]) continue;
    const values = series.pickRate.filter((v, i): v is number => v !== null && days.has(shiftDay(series.start, i)));
    if (!values.length) continue;
    const mean = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
    if (!best || mean > best.pickRate || (mean === best.pickRate && slug < best.slug)) best = { slug, name: names[slug], pickRate: mean };
  }
  return best;
}
