/**
 * The weekly challenges of the official server, and which one a week gets.
 * Each must be provable with one end-of-game screenshot. Texts live in
 * `i18n/events/*.json` under `events.challenges.<id>`; a `hint` adds the
 * heroes that fit, read from the site's live statistics when the week's
 * post is made (left out when the statistics do not answer).
 */

export type ChallengeHint = "lowWin" | "lowPick" | "highBan" | "topWin" | "newest";

export interface Challenge {
  id: string;
  hint?: ChallengeHint;
}

export const CHALLENGES: readonly Challenge[] = [
  { id: "underdog", hint: "lowWin" },
  { id: "supportMvp" },
  { id: "noDeath" },
  { id: "quickWin" },
  { id: "hidden", hint: "lowPick" },
  { id: "banned", hint: "highBan" },
  { id: "assists" },
  { id: "participation" },
  { id: "tankDamage" },
  { id: "offMeta" },
  { id: "kda" },
  { id: "behindKills" },
  { id: "loseMvp" },
  { id: "noMarksman" },
  { id: "supportKills" },
  { id: "strongest", hint: "topWin" },
  { id: "brawl" },
  { id: "richest" },
  { id: "fighterRoam" },
  { id: "turrets" },
  { id: "serverStack" },
  { id: "fresh", hint: "newest" },
  { id: "maniac" },
  { id: "firstTime" },
  { id: "mostDamageTaken" },
  { id: "noBoots" },
  { id: "duo" },
  { id: "mageExp" },
  { id: "highScore" },
  { id: "teamKills" },
];

/** No challenge comes back before this many other weeks have passed. */
export const NO_REPEAT_WEEKS = 24;

/** A small stable hash: the same week always draws the same challenge. */
function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/**
 * The week's challenge: drawn (stably, from the week) among those not given
 * in the last `NO_REPEAT_WEEKS` weeks. `recent`: the ids of the previous
 * weeks' challenges, most recent first.
 */
export function pickChallenge(week: string, recent: readonly string[], list: readonly Challenge[] = CHALLENGES, avoid = NO_REPEAT_WEEKS): Challenge {
  const banned = new Set(recent.slice(0, Math.min(avoid, list.length - 1)));
  const candidates = list.filter((c) => !banned.has(c.id));
  const pool = candidates.length ? candidates : list;
  return pool[hash(week) % pool.length]!;
}

export interface HintRanking {
  slug: string;
  name: string;
  winRate: number | null;
  banRate: number | null;
  pickRate: number | null;
}

export interface HintHero {
  slug: string;
  name: string;
  release: string | null;
}

/** Win rate (in percent) under which a hero counts as an underdog. */
export const UNDERDOG_WIN_RATE = 48;
const HINT_SIZE = 5;

/** The heroes a hint suggests, up to five names; empty when nothing fits. */
export function hintHeroes(hint: ChallengeHint, rankings: readonly HintRanking[], heroes: readonly HintHero[] = []): string[] {
  const rated = (key: "winRate" | "banRate" | "pickRate") => rankings.filter((r): r is HintRanking & Record<typeof key, number> => typeof r[key] === "number");
  const names = (list: readonly { name: string }[]) => list.slice(0, HINT_SIZE).map((r) => r.name);
  switch (hint) {
    case "lowWin":
      return names(rated("winRate").filter((r) => r.winRate < UNDERDOG_WIN_RATE).sort((a, b) => a.winRate - b.winRate));
    case "topWin":
      return names(rated("winRate").sort((a, b) => b.winRate - a.winRate));
    case "highBan":
      return names(rated("banRate").sort((a, b) => b.banRate - a.banRate));
    case "lowPick":
      return names(rated("pickRate").sort((a, b) => a.pickRate - b.pickRate));
    case "newest": {
      const dated = heroes.flatMap((h) => {
        const at = h.release ? Date.parse(h.release) : NaN;
        return Number.isFinite(at) ? [{ name: h.name, at }] : [];
      });
      return names(dated.sort((a, b) => b.at - a.at));
    }
  }
}
