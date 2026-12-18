import { skinsById } from "./catalog";
import { rankSkins, type ReviewSummary } from "./logic";

/** Rankings shorter than this stay out of search results: a near-empty list is not worth one. */
export const INDEX_OVERALL = 10;
export const INDEX_HERO = 3;

export const ofHero = (summaries: ReadonlyMap<string, ReviewSummary>, hero: string) =>
  new Map([...summaries].filter(([id]) => skinsById.get(id)?.hero.slug === hero));

export function rankedCount(summaries: ReadonlyMap<string, ReviewSummary> | null, hero?: string): number {
  if (!summaries) return 0;
  return rankSkins(hero ? ofHero(summaries, hero) : summaries).length;
}

/** Heroes whose own ranking is long enough to be indexed. */
export function heroesWithRanking(summaries: ReadonlyMap<string, ReviewSummary>): string[] {
  const count = new Map<string, number>();
  for (const r of rankSkins(summaries)) {
    const hero = skinsById.get(r.skinId)?.hero.slug;
    if (hero) count.set(hero, (count.get(hero) ?? 0) + 1);
  }
  return [...count].filter(([, n]) => n >= INDEX_HERO).map(([hero]) => hero).sort();
}
