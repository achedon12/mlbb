import type { Lane } from "@/lib/types";

/** A hero's score is the share of its lane's voters who named it; the score gives the tier. */

export const LANES_VOTE: readonly Lane[] = ["Gold", "Exp", "Mid", "Jungle", "Roam"];
export const MAX_PICKS = 5;
export const COMMUNITY_TIERS = ["S", "A", "B", "C", "D"] as const;
export type CommunityTier = (typeof COMMUNITY_TIERS)[number];

/** Five picks among 20-40 heroes give about 15 % by chance: B is the middle, S four voters in ten. */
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
  voters: number;
  lanes: TierLane[];
}

/** A member counts once per lane, a hero once per member; `nameOf` undefined drops unlisted heroes. */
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

/** The official server's time zone: a vote counts for the month it is cast in. */
export function parisMonth(at: Date): string {
  const p = Object.fromEntries(PARIS.formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}`;
}

export const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
