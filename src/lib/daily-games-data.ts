import draftSpy from "@/data/daily-games/draft-spy.json";
import exactGold from "@/data/daily-games/exact-gold.json";
import pickBan from "@/data/daily-games/pick-ban.json";
import generatedVisuals from "@/data/game/visuals.json";
import type { Locale } from "@/i18n/config";
import type { DailyGameId } from "./daily-games";
import { itemsFor } from "./data";

/** The frozen puzzles, by game then by day. Server side only: they hold the answers to come. */
const PUZZLES: Record<DailyGameId, Record<string, unknown>> = {
  "pick-ban": pickBan,
  "draft-spy": draftSpy,
  "exact-gold": exactGold,
};

export const dailyPuzzle = (id: DailyGameId, day: string): unknown => PUZZLES[id][day] ?? null;

const ICONS = (generatedVisuals as unknown as { items: Record<string, string> }).items;

/** Name and icon of the items Exact Gold may put on the counter (removed ones too: a frozen puzzle may still hold one). */
export function exactGoldItems(locale: Locale) {
  const used = new Set(Object.values(exactGold as unknown as Record<string, { items: { slug: string }[] }>).flatMap((p) => p.items.map((o) => o.slug)));
  return Object.fromEntries(
    itemsFor(locale)
      .filter((o) => used.has(o.slug))
      .map((o) => [o.slug, { name: o.name, icon: ICONS[o.slug] ?? null }]),
  );
}
