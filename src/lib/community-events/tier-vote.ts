import type { Lane } from "@/lib/types";

/**
 * The official Discord server's monthly community tier list, pure: members
 * name up to `MAX_PICKS` "strongest" heroes per lane (bot
 * `managers/community-events.ts`); at the end of the month each hero's
 * score is the share of its lane's voters who named it, and the score gives
 * the tier. Stored by `store.ts`, shown on `/tier-list/community`.
 */

export const LANES_VOTE: readonly Lane[] = ["Gold", "Exp", "Mid", "Jungle", "Roam"];
export const MAX_PICKS = 5;
export const COMMUNITY_TIERS = ["S", "A", "B", "C", "D"] as const;
export type CommunityTier = (typeof COMMUNITY_TIERS)[number];

/**
 * Lowest share of a lane's voters for each tier. With five picks among
 * twenty to forty heroes, a hero named by chance gets about 15 %: B is the
 * middle, S a hero four voters in ten agree on.
 */
export const TIER_THRESHOLDS: readonly [CommunityTier, number][] = [
  ["S", 0.4],
  ["A", 0.25],
  ["B", 0.15],
  ["C", 0.08],
  ["D", 0],
];

export function tierOf(share: number): CommunityTier {
  return TIER_THRESHOLDS.find(([, min]) => share >= min)![0];
}

export interface VoteRow {
  discordUserId: string;
  lane: string;
  heroes: string[];
}

export interface TierHero {
  slug: string;
  name: string;
  votes: number;
  /** 0–1: the share of the lane's voters who named the hero. */
  share: number;
  tier: CommunityTier;
}

export interface TierLane {
  lane: Lane;
  voters: number;
  heroes: TierHero[];
}

export interface TierResults {
  month: string;
  /** Members with at least one hero named, in any lane. */
  voters: number;
  lanes: TierLane[];
}

/**
 * The month's tier list from its votes. `nameOf` gives a hero's name, and
 * undefined for a hero no longer listed (dropped). A member counts once per
 * lane (one row per member and lane), a hero once per member.
 */
export function tallyTierVotes(month: string, rows: readonly VoteRow[], nameOf: (slug: string) => string | undefined): TierResults {
  const members = new Set<string>();
  const lanes = LANES_VOTE.map((lane): TierLane => {
    const counts = new Map<string, number>();
    const voters = new Set<string>();
    for (const row of rows) {
      if (row.lane !== lane) continue;
      const heroes = [...new Set(row.heroes)].filter((slug) => nameOf(slug) !== undefined).slice(0, MAX_PICKS);
      if (!heroes.length) continue;
      voters.add(row.discordUserId);
      members.add(row.discordUserId);
      for (const slug of heroes) counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
    const heroes = [...counts]
      .map(([slug, votes]) => {
        const share = votes / voters.size;
        return { slug, name: nameOf(slug)!, votes, share: Math.round(share * 1000) / 1000, tier: tierOf(share) };
      })
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "en"));
    return { lane, voters: voters.size, heroes };
  });
  return { month, voters: members.size, lanes };
}

const PARIS = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" });

/** The month (YYYY-MM) in Paris, the official server's time: a vote counts for the month it is cast in. */
export function parisMonth(at: Date): string {
  const p = Object.fromEntries(PARIS.formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}`;
}

export const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
