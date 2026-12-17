import type { SeriesRate } from "@/lib/evolution";
import { rankPredictors, type ScoredPrediction, type Standing } from "@/lib/predictions/logic";
import { shiftDay } from "@/lib/quiz";
import { rankWeek, type WeeklyEntry, type WeeklyRow } from "./weekly";

/**
 * A server's weekly recap, pure: the daily games' podium, the week's best
 * predictors and the most picked hero in ranked. The route
 * (`/api/bot/community/recap`) reads the rows; the bot writes the post.
 */

/** Places shown per leaderboard. */
export const RECAP_TOP = 3;

/** The bot's lease on a server's recap (a `CommunityRecord`); the bot uses the same key. */
export const recapKey = (guildId: string, week: string) => `recap:${guildId}:${week}`;

/** The member count the bot saved with a recap record, if any. */
export function recordedMembers(data: unknown): number | null {
  const members = data && typeof data === "object" ? (data as { members?: unknown }).members : undefined;
  return typeof members === "number" && Number.isSafeInteger(members) && members >= 0 ? members : null;
}

/** The week's daily games podium so far (at least a point). */
export function recapLeaders(rows: WeeklyRow[], monday: string): WeeklyEntry[] {
  return rankWeek(rows, monday, RECAP_TOP).filter((e) => e.points > 0);
}

/** The best predictors over the week's finished matches (at least a point). */
export function recapPredictors(predictions: ScoredPrediction[]): Standing[] {
  return rankPredictors(predictions)
    .filter((s) => s.points > 0)
    .slice(0, RECAP_TOP);
}

export interface RecapHero {
  slug: string;
  name: string;
  /** Mean pick rate over the week's measured days, in percent. */
  pickRate: number;
}

/**
 * The hero with the highest mean pick rate (all ranks) over the week's days
 * with a measure; null when the week has none.
 */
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
