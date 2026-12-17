/**
 * Discord Linked Roles: what MLBBDex tells Discord about a player.
 *
 * A server admin creates a role with "Links" → MLBBDex and a condition on
 * these fields (Discord allows five per app, compared as integers, dates or
 * booleans). The player opens the role in Discord's "Linked Roles" menu,
 * goes through `/api/discord/linked-role`, and Discord grants the role while
 * the values pushed for them meet the condition.
 *
 * The fields (`schema.json`, registered by `scripts/discord-role-metadata.mjs`):
 *
 * - `rank_tier` (at least): the current rank on the ladder below, 1 to 10.
 * - `mythic_points` (at least): stars earned since entering Mythic, 0 below.
 * - `main_lane` (equal): the lane most of the season's matches went to, as a
 *   code: 1 Gold, 2 EXP, 3 Mid, 4 Jungle, 5 Roam. Discord has no string
 *   field; one integer compared with "equal" lets an admin make one role per
 *   lane with a single field, where booleans would take all five.
 * - `season_matches` (at least): matches of the latest season.
 * - `win_rate` (at least): win rate of the latest season, whole percent.
 *
 * Everything comes from the `/profile` card's snapshot (`ProfileSnapshot`):
 * a field Discord does not get counts as unmet, so a value that is not
 * known (no rank read, all-seasons figures only, no hero the site knows) is
 * left out rather than guessed. A card that is missing or too old to show
 * gives no field at all: every linked role goes.
 *
 * Pure: the store passes the card, the tests a sample.
 */
import type { Lane } from "@/lib/types";
import { SNAPSHOT_MAX_MS, type ProfileSnapshot } from "@/lib/discord-profile/snapshot";
import schema from "./schema.json";

/** Shown in the member's Connections panel and in the role's requirements. */
export const PLATFORM_NAME = "MLBBDex";

/** Discord's metadata field types (application role connection metadata). */
export const METADATA_TYPE = {
  INTEGER_LESS_THAN_OR_EQUAL: 1,
  INTEGER_GREATER_THAN_OR_EQUAL: 2,
  INTEGER_EQUAL: 3,
  INTEGER_NOT_EQUAL: 4,
  DATETIME_LESS_THAN_OR_EQUAL: 5,
  DATETIME_GREATER_THAN_OR_EQUAL: 6,
  BOOLEAN_EQUAL: 7,
  BOOLEAN_NOT_EQUAL: 8,
} as const;

export interface MetadataField {
  type: number;
  key: string;
  name: string;
  name_localizations: Record<string, string>;
  description: string;
  description_localizations: Record<string, string>;
}

/** The registered fields, as sent to Discord. */
export const METADATA_SCHEMA: MetadataField[] = schema;

export type MetadataKey = "rank_tier" | "mythic_points" | "main_lane" | "season_matches" | "win_rate";

/**
 * The rank ladder of `rank_tier`. Below Mythic, one step per rank (its
 * divisions and stars do not count); the Mythic family splits by points as
 * in the game (`src/lib/ranks.ts`): Honor at 25, Glory at 50, Immortal at 100.
 */
export const RANK_TIERS = [
  "warrior",
  "elite",
  "master",
  "grandmaster",
  "epic",
  "legend",
  "mythic",
  "mythic-honor",
  "mythic-glory",
  "mythic-immortal",
] as const;

/** First rank_level of each rank below Mythic (`ranks.ts`), and of Mythic. */
const RANK_STARTS = [1, 11, 26, 46, 76, 106, 136];
/** rank_level of Mythic with 0 points. */
const MYTHIC_BASE = 136;
const MYTHIC_STEPS = [
  { points: 100, tier: 10 },
  { points: 50, tier: 9 },
  { points: 25, tier: 8 },
  { points: 0, tier: 7 },
];

/** `rank_tier` of a rank_level (1 to 10), or null when the rank is unknown (0). */
export function rankTier(rankLevel: number): number | null {
  if (!Number.isInteger(rankLevel) || rankLevel < 1) return null;
  if (rankLevel >= MYTHIC_BASE) {
    const points = rankLevel - MYTHIC_BASE;
    return MYTHIC_STEPS.find((s) => points >= s.points)!.tier;
  }
  let tier = 1;
  RANK_STARTS.forEach((start, i) => {
    if (rankLevel >= start) tier = i + 1;
  });
  return tier;
}

/** Mythic points of a rank_level: 0 below Mythic, null when the rank is unknown. */
export function mythicPoints(rankLevel: number): number | null {
  if (!Number.isInteger(rankLevel) || rankLevel < 1) return null;
  return Math.max(0, rankLevel - MYTHIC_BASE);
}

/** `main_lane` codes. */
export const LANE_CODES: Record<Lane, number> = { Gold: 1, Exp: 2, Mid: 3, Jungle: 4, Roam: 5 };

/**
 * The lane most of the card's matches went to: each of the most played
 * heroes counts its matches for its first lane on the site's sheet. Null
 * when none of them is a hero the site knows.
 */
export function mainLane(heroes: ProfileSnapshot["heroes"], laneOf: (slug: string) => Lane | null): number | null {
  const totals = new Map<Lane, number>();
  for (const h of heroes) {
    const lane = h.slug && h.matches > 0 ? laneOf(h.slug) : null;
    if (lane) totals.set(lane, (totals.get(lane) ?? 0) + h.matches);
  }
  let best: { lane: Lane; matches: number } | null = null;
  // Ties go to the lane listed first in LANE_CODES: the same answer every time.
  for (const lane of Object.keys(LANE_CODES) as Lane[]) {
    const matches = totals.get(lane) ?? 0;
    if (matches > 0 && (!best || matches > best.matches)) best = { lane, matches };
  }
  return best ? LANE_CODES[best.lane] : null;
}

/** The values for Discord: strings of integers, only the known ones. */
export function roleMetadata(snapshot: ProfileSnapshot, laneOf: (slug: string) => Lane | null): Partial<Record<MetadataKey, string>> {
  const out: Partial<Record<MetadataKey, string>> = {};
  const tier = rankTier(snapshot.rankLevel);
  const points = mythicPoints(snapshot.rankLevel);
  if (tier !== null) out.rank_tier = String(tier);
  if (points !== null) out.mythic_points = String(points);
  const lane = mainLane(snapshot.heroes, laneOf);
  if (lane !== null) out.main_lane = String(lane);
  // All-seasons figures (the season's heroes were not readable) would not be "this season".
  if (snapshot.season !== null) {
    out.season_matches = String(snapshot.matches);
    if (snapshot.matches > 0) out.win_rate = String(Math.floor((Math.min(snapshot.wins, snapshot.matches) / snapshot.matches) * 100));
  }
  return out;
}

export interface ConnectionCard {
  public: boolean;
  snapshot: ProfileSnapshot | null;
  snapshotAt: Date;
}

export interface RoleConnectionBody {
  platform_name: string;
  platform_username?: string;
  metadata: Partial<Record<MetadataKey, string>>;
}

/**
 * The body of `PUT /users/@me/applications/{app}/role-connection`. The
 * in-game name only when the player made their card public: otherwise the
 * connection shows "MLBBDex" alone. No card, or figures older than the
 * card's 30 days: no metadata, which takes every linked role away.
 */
export function roleConnectionBody(card: ConnectionCard | null, laneOf: (slug: string) => Lane | null, now = Date.now()): RoleConnectionBody {
  const fresh = card?.snapshot && now - card.snapshotAt.getTime() <= SNAPSHOT_MAX_MS ? card.snapshot : null;
  if (!card || !fresh) return { platform_name: PLATFORM_NAME, metadata: {} };
  const body: RoleConnectionBody = { platform_name: PLATFORM_NAME, metadata: roleMetadata(fresh, laneOf) };
  if (card.public && fresh.name && fresh.name !== "?") body.platform_username = fresh.name.slice(0, 100);
  return body;
}

/**
 * The official server's roles a member qualifies for (the bot's fixed set,
 * `bot/src/managers/linked-roles.ts`), from the same values: their current
 * rank from Epic up, and their main lane. Nothing without values: every
 * role goes.
 */
const RANK_ROLES: Record<number, string> = {
  5: "rank_epic",
  6: "rank_legend",
  7: "rank_mythic",
  8: "rank_honor",
  9: "rank_glory",
  10: "rank_immortal",
};
const LANE_ROLES: Record<number, string> = { 1: "lane_gold", 2: "lane_exp", 3: "lane_mid", 4: "lane_jungle", 5: "lane_roam" };

export function plannedRoleKeys(metadata: Partial<Record<MetadataKey, string>>): string[] {
  const keys: string[] = [];
  const rank = RANK_ROLES[Number(metadata.rank_tier)];
  const lane = LANE_ROLES[Number(metadata.main_lane)];
  if (rank) keys.push(rank);
  if (lane) keys.push(lane);
  return keys;
}
