import { allHeroes } from "@/lib/data";
import type { Hero, Skin } from "@/lib/types";

/** Catalogue ids are unique across heroes: a review names its skin by id alone. */
export const skinsById: ReadonlyMap<string, { hero: Hero; skin: Skin }> = new Map(
  allHeroes.flatMap((hero) => hero.skins.map((skin) => [skin.id, { hero, skin }] as const)),
);

/** The diamond price when the catalogue gives a plain number, never a guess. */
export function diamondPrice(skin: Skin): number | null {
  const dm = skin.price.dm;
  return dm && /^\d+$/.test(dm) ? Number(dm) : null;
}
