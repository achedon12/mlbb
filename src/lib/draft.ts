import type { Role } from "./types";
import type { Lane } from "./types";

/** Countering a specific opponent weighs more than half a point of win rate. */

export const LANES: Lane[] = ["Gold", "Jungle", "Mid", "Exp", "Roam"];

/** Still present in shared addresses (`?lane=Or`). */
export const LEGACY_LANES: Record<string, Lane> = { Or: "Gold", Experience: "Exp", Milieu: "Mid" };
export const laneFromParam = (value: string | null): Lane | null =>
  value === null ? null : (LANES.find((l) => l === value) ?? LEGACY_LANES[value] ?? null);
export const ROLES: Role[] = ["Tank", "Fighter", "Assassin", "Mage", "Marksman", "Support"];

/** Anything more would weigh the page down. */
export interface DraftHero {
  slug: string;
  name: string;
  lanes: Lane[];
  roles: Role[];
  icon: string | null;
  win: number | null;
  strongAgainst: string[];
  weakAgainst: string[];
  synergies: string[];
}

export interface Reason {
  type: "counter" | "countered" | "synergy" | "win";
  detail: string;
  favorable: boolean;
}

export interface Suggestion {
  hero: DraftHero;
  score: number;
  reasons: Reason[];
}

/** Synergy helps but does not decide a lane duel; win rate only breaks ties. */
const WEIGHT = {
  counter: 3,
  counteredBy: -3,
  synergy: 1.5,
  win: 0.4,
};

export function suggest({
  candidates,
  lane,
  enemies,
  allies,
  limit = 3,
  locale = "en",
}: {
  candidates: DraftHero[];
  lane: Lane;
  enemies: string[];
  allies: string[];
  limit?: number;
  locale?: string;
}): Suggestion[] {
  const taken = new Set([...enemies, ...allies]);
  const rate = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return candidates
    .filter((h) => h.lanes.includes(lane) && !taken.has(h.slug))
    .map((h) => {
      const reasons: Reason[] = [];
      let score = 0;

      // A counter relation is declared on one side only: both directions are read or half stay invisible.
      const byEnemy = new Map(
        candidates.filter((c) => enemies.includes(c.slug)).map((c) => [c.slug, c]),
      );

      const counters = enemies.filter(
        (e) => h.strongAgainst.includes(e) || byEnemy.get(e)?.weakAgainst.includes(h.slug),
      );
      if (counters.length > 0) {
        score += counters.length * WEIGHT.counter;
        const names = counters.map((e) => byEnemy.get(e)?.name ?? e).join(", ");
        reasons.push({ type: "counter", detail: names, favorable: true });
      }

      const suffered = enemies.filter(
        (e) => h.weakAgainst.includes(e) || byEnemy.get(e)?.strongAgainst.includes(h.slug),
      );
      if (suffered.length > 0) {
        score += suffered.length * WEIGHT.counteredBy;
        const names = suffered.map((e) => byEnemy.get(e)?.name ?? e).join(", ");
        reasons.push({ type: "countered", detail: names, favorable: false });
      }

      const byAlly = new Map(
        candidates.filter((c) => allies.includes(c.slug)).map((c) => [c.slug, c]),
      );
      const combine = allies.filter(
        (a) => h.synergies.includes(a) || byAlly.get(a)?.synergies.includes(h.slug),
      );
      if (combine.length > 0) {
        score += combine.length * WEIGHT.synergy;
        const names = combine.map((a) => byAlly.get(a)?.name ?? a).join(", ");
        reasons.push({ type: "synergy", detail: names, favorable: true });
      }

      if (h.win !== null) {
        score += (h.win - 50) * WEIGHT.win;
        if (h.win >= 53) {
          reasons.push({ type: "win", detail: rate.format(h.win), favorable: true });
        } else if (h.win <= 47) {
          reasons.push({ type: "win", detail: rate.format(h.win), favorable: false });
        }
      }

      return { hero: h, score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** A suggestion with no argument only says "no known counter", which teaches nothing. */
export const argued = (s: Suggestion): boolean => s.reasons.length > 0;

export interface SplitSuggestions {
  head: Suggestion[];
  tail: Suggestion[];
}

/** Silent suggestions never pad the head: a short, useful list beats a padded one. */
export function splitSuggestions(list: Suggestion[], top = 3): SplitSuggestions {
  const strong = list.filter(argued);
  const silent = list.filter((s) => !argued(s));
  return { head: strong.slice(0, top), tail: [...strong.slice(top), ...silent] };
}
