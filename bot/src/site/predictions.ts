import { z } from "zod";
import type { SiteRequester } from "./community.js";
import { predictionBoard, record, syncAnswer, voteAnswer, weeklyBoard } from "./predictions-schemas.js";
import { anyBody } from "./schemas.js";

export type * from "./predictions-schemas.js";

/**
 * The site's side of the esports predictions and weekly champions
 * (`/api/bot/community/*`): the predictions, the bot's one-off records
 * (posts, roles) and the week's daily games, per server. Same signed client
 * as everything else, through `SiteRequester`.
 */

export interface Vote {
  id: number;
  guildId: string;
  discordUserId: string;
  discordUserName: string;
  pick: 1 | 2;
  scoreA: number | null;
  scoreB: number | null;
}

export function predictionsApi(site: SiteRequester) {
  return {
    syncPredictions: () => site.request("POST", "/api/bot/community/predictions/sync", syncAnswer, { perGuild: true }, 20_000),
    markMatch: (id: number, guildId: string, change: { posted?: { channelId: string; messageId: string }; locked?: boolean; resolved?: boolean }) =>
      site.request("POST", "/api/bot/community/predictions/mark", anyBody, { id, guildId, ...change }),
    /** Claims a match's post in a server before sending it; false: posted there, or held. */
    claimPost: async (id: number, guildId: string) =>
      (await site.request("POST", "/api/bot/community/predictions/mark", z.object({ claimed: z.boolean() }), { id, guildId, claim: true })).claimed,
    releasePost: (id: number, guildId: string) => site.request("POST", "/api/bot/community/predictions/mark", anyBody, { id, guildId, release: true }),
    vote: (v: Vote) => site.request("POST", "/api/bot/community/predictions/vote", voteAnswer, v),
    predictionBoard: (user: string, guildId: string, slug?: string) =>
      site.request(
        "GET",
        `/api/bot/community/predictions/leaderboard?user=${user}&guild=${guildId}${slug ? `&slug=${encodeURIComponent(slug)}` : ""}`,
        predictionBoard,
      ),
    record: async (key: string) =>
      (await site.request("GET", `/api/bot/community/records?key=${encodeURIComponent(key)}`, z.object({ record: record.nullable() }))).record,
    claim: async (key: string) => (await site.request("POST", "/api/bot/community/records", z.object({ claimed: z.boolean() }), { action: "claim", key })).claimed,
    done: (key: string, data: Record<string, unknown> = {}) => site.request("POST", "/api/bot/community/records", anyBody, { action: "done", key, data }),
    release: (key: string) => site.request("POST", "/api/bot/community/records", anyBody, { action: "release", key }),
    weekly: (guildId: string, monday: string) => site.request("GET", `/api/bot/community/weekly?guild=${guildId}&week=${monday}`, weeklyBoard),
  };
}
export type PredictionsApi = ReturnType<typeof predictionsApi>;
