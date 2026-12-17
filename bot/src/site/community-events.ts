import { z } from "zod";
import { anyBody } from "./schemas.js";

/**
 * The site's side of the official server's monthly tier list vote and weekly
 * challenge (`/api/bot/community/tier-vote`, `/api/bot/community/challenge`),
 * through the same signed client as everything else. Zod only, nothing of
 * discord.js: the site's tests can parse its own answers with these.
 */

export interface SiteRequester {
  request<T>(method: "GET" | "POST", path: string, schema: z.ZodType<T>, body?: unknown, timeoutMs?: number): Promise<T>;
}

const TIER_VOTE = "/api/bot/community/tier-vote";
const CHALLENGE = "/api/bot/community/challenge";

export const COMMUNITY_TIERS = ["S", "A", "B", "C", "D"] as const;
export type CommunityTier = (typeof COMMUNITY_TIERS)[number];

const tierHero = z.object({
  slug: z.string(),
  name: z.string(),
  votes: z.number().int(),
  share: z.number(),
  tier: z.enum(COMMUNITY_TIERS),
});
const tierLane = z.object({ lane: z.string(), voters: z.number().int(), heroes: z.array(tierHero) });
export const tierResults = z.object({ month: z.string(), voters: z.number().int(), lanes: z.array(tierLane) });
export type TierResults = z.infer<typeof tierResults>;

const monthState = z.object({
  month: z.string(),
  channelId: z.string().nullable(),
  messageId: z.string().nullable(),
  opened: z.boolean(),
  closed: z.boolean(),
});
export type TierMonthState = z.infer<typeof monthState>;

export const picksAnswer = z.object({ status: z.enum(["ok", "closed", "invalid"]), heroes: z.array(z.string()).catch([]) });
export type PicksAnswer = z.infer<typeof picksAnswer>;

const weekState = z.object({
  week: z.string(),
  challengeId: z.string().nullable(),
  channelId: z.string().nullable(),
  messageId: z.string().nullable(),
  threadId: z.string().nullable(),
  lastMessageId: z.string().nullable(),
  opened: z.boolean(),
  closed: z.boolean(),
});
export type WeekState = z.infer<typeof weekState>;

const storedEntry = z.object({
  discordUserId: z.string(),
  discordUserName: z.string(),
  messageId: z.string(),
  postedAt: z.string(),
});

export const challengeState = z.object({
  week: weekState.nullable(),
  /** Challenge ids of the previous weeks, most recent first. */
  recent: z.array(z.string()).catch([]),
  /** The role and who holds it, as left by the last announcement. */
  role: z.object({ roleId: z.string().nullable(), holderId: z.string().nullable() }).catch({ roleId: null, holderId: null }),
  entries: z.array(storedEntry).catch([]),
});
export type ChallengeState = z.infer<typeof challengeState>;

const claimed = z.object({ claimed: z.boolean() });

export function communityEventsApi(site: SiteRequester) {
  return {
    // ── Monthly tier list vote ────────────────────────────────
    picks: (month: string, discordUserId: string, lane: string) =>
      site.request("POST", TIER_VOTE, picksAnswer, { action: "picks", month, discordUserId, lane }),
    vote: (month: string, discordUserId: string, discordUserName: string, lane: string, heroes: string[]) =>
      site.request("POST", TIER_VOTE, picksAnswer, { action: "vote", month, discordUserId, discordUserName, lane, heroes }),
    monthState: async (month: string) => (await site.request("POST", TIER_VOTE, z.object({ state: monthState.nullable() }), { action: "state", month })).state,
    claimMonth: async (month: string, step: "open" | "close") => (await site.request("POST", TIER_VOTE, claimed, { action: "claim", month, step })).claimed,
    releaseMonth: (month: string) => site.request("POST", TIER_VOTE, anyBody, { action: "release", month }),
    opened: (month: string, channelId: string, messageId: string) => site.request("POST", TIER_VOTE, anyBody, { action: "opened", month, channelId, messageId }),
    results: (month: string) => site.request("POST", TIER_VOTE, tierResults, { action: "results", month }, 20_000),
    closedMonth: (month: string, messageId: string | null) => site.request("POST", TIER_VOTE, anyBody, { action: "closed", month, messageId }),

    // ── Weekly challenge ─────────────────────────────────────
    challengeState: (week: string) => site.request("POST", CHALLENGE, challengeState, { action: "state", week }),
    claimWeek: async (week: string, step: "open" | "close") => (await site.request("POST", CHALLENGE, claimed, { action: "claim", week, step })).claimed,
    releaseWeek: (week: string) => site.request("POST", CHALLENGE, anyBody, { action: "release", week }),
    openedWeek: (week: string, data: { challengeId: string; channelId: string; messageId: string; threadId: string | null }) =>
      site.request("POST", CHALLENGE, anyBody, { action: "opened", week, ...data }),
    addEntries: (week: string, entries: { discordUserId: string; discordUserName: string; messageId: string; postedAt: string }[], lastMessageId: string | null) =>
      site.request("POST", CHALLENGE, z.object({ accepted: z.array(z.string()).catch([]) }), { action: "entries", week, entries, lastMessageId }),
    closedWeek: (
      week: string,
      data: { votes: { messageId: string; votes: number }[]; winner: { discordUserId: string; messageId: string; votes: number } | null; roleId: string | null; holderId: string | null },
    ) => site.request("POST", CHALLENGE, anyBody, { action: "closed", week, ...data }),
  };
}
export type CommunityEventsApi = ReturnType<typeof communityEventsApi>;
