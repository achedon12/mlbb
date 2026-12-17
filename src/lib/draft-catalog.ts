import statistics from "@/data/game/statistics.json";
import { teammates, allHeroes } from "./data";
import type { DraftHero } from "./draft";
import { rankingFull } from "./tier-list";

/** Server-side only: it pulls data the browser does not need. */
interface Relation {
  strongAgainst: string[];
  weakAgainst: string[];
  synergies: string[];
}

const relations = statistics.relations as unknown as Record<string, Relation>;

/** Full profiles carry skills and skins that weigh a lot multiplied by 133 heroes. */
export function draftHeroes(): DraftHero[] {
  const rate = new Map(rankingFull.map((e) => [e.hero.slug, e.winRate]));
  return allHeroes.map((h) => ({
    slug: h.slug,
    name: h.name,
    lanes: h.lanes,
    roles: h.roles,
    icon: h.images.icon ?? h.images.portrait,
    win: rate.get(h.slug) ?? null,
    strongAgainst: relations[h.slug]?.strongAgainst ?? [],
    weakAgainst: relations[h.slug]?.weakAgainst ?? [],
    // Wiki synergies plus the teammates who raise the hero's win rate most in ranked.
    synergies: [
      ...new Set([...(relations[h.slug]?.synergies ?? []), ...(teammates[h.slug]?.all ?? []).map((c) => c.slug)]),
    ],
  }));
}
