import ranksData from "@/data/game/ranks.json";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { laneFromParam } from "@/lib/draft";
import type { Lane, Role } from "@/lib/types";

const IMAGES = (ranksData as { images: Record<string, string> }).images;

/** `all` has no emblem: a neutral one would suggest a rank filter that is not applied. */
const KEY_RANK: Record<MeasuredRank, string | null> = {
  all: null,
  epic: "epic",
  legend: "legend",
  mythic: "mythic",
  honor: "mythic-honor",
  glory: "mythic-glory",
};

export function imageRank(rank: MeasuredRank): string | null {
  const key = KEY_RANK[rank];
  return key ? (IMAGES[key] ?? null) : null;
}

export const IMAGE_ROLE: Record<Role, string> = {
  Tank: "/visuels/emblemes/tank-emblem.webp",
  Fighter: "/visuels/emblemes/fighter-emblem.webp",
  Assassin: "/visuels/emblemes/assassin-emblem.webp",
  Mage: "/visuels/emblemes/mage-emblem.webp",
  Marksman: "/visuels/emblemes/marksman-emblem.webp",
  Support: "/visuels/emblemes/support-emblem.webp",
};

export function imageRole(role: string): string | undefined {
  return IMAGE_ROLE[role as Role];
}

/** The sync writes the files under the site's own lane tokens. */
export const IMAGE_LANE: Record<Lane, string> = {
  Gold: "/visuels/lanes/gold.webp",
  Jungle: "/visuels/lanes/jungle.webp",
  Mid: "/visuels/lanes/mid.webp",
  Exp: "/visuels/lanes/exp.webp",
  Roam: "/visuels/lanes/roam.webp",
};

/** Including addresses that still carry its old name. */
export function imageLane(lane: string): string | undefined {
  return IMAGE_LANE[(laneFromParam(lane) ?? lane) as Lane];
}
