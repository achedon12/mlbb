import { z } from "zod";
import type { SiteRequester } from "./community.js";
import { snowflake } from "./schemas.js";

/**
 * The site's side of the weekly recap: the servers that want one
 * (`/api/bot/community/recap/guilds`), a server's week
 * (`/api/bot/community/recap`) and the `/recap` setting
 * (`/api/bot/guilds/:id/weekly-recap`). Zod only, nothing of discord.js.
 * Every section falls back to empty: a part the site cannot read is left
 * out of the post, not a reason to skip it.
 */

/** The lease on a server's recap (a community record); the site reads the same key. */
export const recapKey = (guildId: string, week: string) => `recap:${guildId}:${week}`;

const leader = z.object({ rank: z.number().int(), discordUserName: z.string(), points: z.number(), days: z.number() });
const predictor = z.object({ rank: z.number().int(), discordUserName: z.string(), points: z.number(), correct: z.number(), played: z.number() });

export const weeklyRecap = z.object({
  week: z.string(),
  leaders: z.array(leader).catch([]),
  predictors: z.array(predictor).catch([]),
  challenge: z.object({ discordUserId: z.string(), discordUserName: z.string(), votes: z.number() }).nullable().catch(null),
  hero: z.object({ slug: z.string(), name: z.string(), pickRate: z.number() }).nullable().catch(null),
  lfgPosts: z.number().int().catch(0),
  ticketsClosed: z.number().int().catch(0),
  /** The member count saved with last week's recap, if any. */
  previousMembers: z.number().int().nullable().catch(null),
});
export type WeeklyRecap = z.infer<typeof weeklyRecap>;

const recapTarget = z.object({ guildId: snowflake, channelId: snowflake });
export type RecapTarget = z.infer<typeof recapTarget>;

const recapGuilds = z.object({
  guilds: z
    .array(z.unknown())
    .transform((list) => list.flatMap((g) => (recapTarget.safeParse(g).success ? [g as RecapTarget] : [])))
    .catch([]),
});

export function recapApi(site: SiteRequester) {
  return {
    guilds: async () => (await site.request("GET", "/api/bot/community/recap/guilds", recapGuilds)).guilds,
    recap: (guildId: string, week: string, from: number, to: number) =>
      site.request("GET", `/api/bot/community/recap?guild=${guildId}&week=${week}&from=${from}&to=${to}`, weeklyRecap),
    setChannel: async (guildId: string, channelId: string | null) =>
      (await site.request("POST", `/api/bot/guilds/${guildId}/weekly-recap`, z.object({ channelId: snowflake.nullable() }), { channelId })).channelId,
  };
}
export type RecapApi = ReturnType<typeof recapApi>;
