import { heroArt } from "@/components/hero-art";
import type { RegionLore } from "@/lib/lore";
import type { Hero } from "@/lib/types";

/**
 * Heroes with artwork, most skins first (a fair proxy for how iconic a hero
 * is), then by name.
 */
export function regionFaces(region: RegionLore): { hero: Hero; art: string }[] {
  return region.heroes
    .map((hero) => ({ hero, art: heroArt(hero.slug) }))
    .filter((x): x is { hero: Hero; art: string } => !!x.art)
    .sort((a, b) => b.hero.skins.length - a.hero.skins.length || a.hero.name.localeCompare(b.hero.name, "en"));
}
