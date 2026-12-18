import { emblems, slugEmblem } from "@/data/emblems";
import { buildsPlayed, type BuildPlayed } from "./data";
import { LANES } from "./draft";
import type { Hero, Lane } from "./types";

/** The beginner path (`/guides/beginner`): every pick below comes from the synced data, by a stated rule. */

export const EASY_PER_LANE = 3;

/**
 * Three heroes per lane, easiest first: the wiki's difficulty rating (lowest first), then the current win rate
 * (highest first), then the name. Heroes without a rating are left out, and each hero appears in one lane only, the
 * first in `LANES` order where they make the cut, so the fifteen names are fifteen heroes.
 */
export function easyHeroes(
  heroes: readonly Hero[],
  winRate: (slug: string) => number | null,
  perLane = EASY_PER_LANE,
): Record<Lane, Hero[]> {
  const taken = new Set<string>();
  const out = {} as Record<Lane, Hero[]>;
  for (const lane of LANES) {
    out[lane] = heroes
      .filter((h) => h.lanes.includes(lane) && h.ratings.difficulty !== null && !taken.has(h.slug))
      .sort(
        (a, b) =>
          a.ratings.difficulty! - b.ratings.difficulty! ||
          (winRate(b.slug) ?? -1) - (winRate(a.slug) ?? -1) ||
          a.name.localeCompare(b.name, "en"),
      )
      .slice(0, perLane);
    for (const h of out[lane]) taken.add(h.slug);
  }
  return out;
}

type Played = Record<string, Partial<Record<string, Partial<Record<string, BuildPlayed[]>>>>>;

/** The most played build of every hero in that lane, all ranks together. */
function topBuilds(lane: Lane, played: Played): BuildPlayed[] {
  return Object.values(played).flatMap((byLane) => byLane[lane]?.all?.[0] ?? []);
}

function mostCommon(values: (string | null)[], n: number): string[] {
  const count = new Map<string, number>();
  for (const v of values) if (v) count.set(v, (count.get(v) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([v]) => v);
}

export interface LaneKit {
  /** English item names, most common first. */
  items: string[];
  spell: string | null;
  /** The emblem's API name (its role, "Mage"). */
  emblem: string | null;
}

/**
 * What a lane's players actually buy and take: the items, battle spell and emblem found most often in the most
 * played build of each hero played there.
 */
export function laneKits(played: Played = buildsPlayed as Played, items = 3): Record<Lane, LaneKit> {
  const out = {} as Record<Lane, LaneKit>;
  for (const lane of LANES) {
    const builds = topBuilds(lane, played);
    out[lane] = {
      items: mostCommon(builds.flatMap((b) => b.items), items),
      spell: mostCommon(builds.map((b) => b.spell), 1)[0] ?? null,
      emblem: mostCommon(builds.map((b) => b.emblem), 1)[0] ?? null,
    };
  }
  return out;
}

/** The emblem page of an API emblem name; "All", the common emblem, has none. */
export function emblemPage(name: string | null): { slug: string; key: string; name: string } | null {
  const e = name ? emblems.find((x) => x.role === name || x.name === name) : undefined;
  return e ? { slug: slugEmblem(e), key: e.key, name: e.name } : null;
}
