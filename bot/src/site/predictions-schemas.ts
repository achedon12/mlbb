import { z } from "zod";

/**
 * What the site answers on `/api/bot/community/*` (see `predictions.ts`).
 * Zod only, nothing of discord.js: the site's tests parse its own answers
 * with these.
 */

const side = z.union([z.literal(1), z.literal(2)]);

const matchView = z.object({
  id: z.number().int(),
  slug: z.string(),
  tournament: z.string(),
  url: z.string(),
  teamA: z.string(),
  teamB: z.string(),
  startsAt: z.string(),
  bestOf: z.number().int().min(1).max(9).catch(3),
  stage: z.string().nullable().catch(null),
  round: z.string().nullable().catch(null),
  channelId: z.string().nullable().catch(null),
  messageId: z.string().nullable().catch(null),
});
export type MatchView = z.infer<typeof matchView>;

const result = z.object({ winner: side, scoreA: z.number().nullable(), scoreB: z.number().nullable() });
export type MatchResult = z.infer<typeof result>;

const resolveTask = matchView.extend({
  result: result.nullable(),
  void: z.boolean(),
  shares: z.object({ total: z.number(), a: z.number(), b: z.number(), percentA: z.number(), percentB: z.number() }),
  correct: z.number(),
  exact: z.number(),
});
export type ResolveTask = z.infer<typeof resolveTask>;

const standing = z.object({
  rank: z.number().int(),
  discordUserId: z.string(),
  discordUserName: z.string(),
  points: z.number(),
  correct: z.number(),
  exact: z.number(),
  played: z.number(),
});
export type Standing = z.infer<typeof standing>;

const boardTask = z.object({
  key: z.string(),
  slug: z.string(),
  tournament: z.string(),
  url: z.string(),
  day: z.string().nullable(),
  entries: z.array(standing),
  winners: z.array(standing).optional(),
});
export type BoardTask = z.infer<typeof boardTask>;

/** One server's work; `channelId`: where new posts go (null: only edits of its posts). */
const guildWork = z.object({
  guildId: z.string(),
  channelId: z.string().nullable().catch(null),
  post: z.array(matchView).catch([]),
  lock: z.array(matchView).catch([]),
  resolve: z.array(resolveTask).catch([]),
  days: z.array(boardTask).catch([]),
  oracle: z.array(boardTask).catch([]),
});
export type GuildWork = z.infer<typeof guildWork>;

/** `guilds`: absent from a site from before (nothing done then). */
export const syncAnswer = z.object({
  guilds: z
    .array(z.unknown())
    .transform((list) => list.flatMap((g) => {
      const parsed = guildWork.safeParse(g);
      return parsed.success ? [parsed.data] : [];
    }))
    .catch([]),
});
export type SyncAnswer = z.infer<typeof syncAnswer>;

export const voteAnswer = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    choice: z.object({ pick: side, scoreA: z.number().nullable(), scoreB: z.number().nullable() }),
    teamA: z.string(),
    teamB: z.string(),
    startsAt: z.string(),
  }),
  z.object({ status: z.enum(["locked", "unknown", "invalid"]) }),
]);
export type VoteAnswer = z.infer<typeof voteAnswer>;

export const predictionBoard = z.object({
  slug: z.string().nullable(),
  tournament: z.string().nullable(),
  url: z.string().nullable(),
  entries: z.array(standing),
  me: standing.nullable(),
  predictors: z.number(),
});
export type PredictionBoard = z.infer<typeof predictionBoard>;

export const record = z.object({ key: z.string(), status: z.string(), data: z.record(z.string(), z.unknown()).catch({}) });
export type CommunityRecord = z.infer<typeof record>;

const weeklyEntry = z.object({
  rank: z.number().int(),
  discordUserId: z.string(),
  discordUserName: z.string(),
  points: z.number(),
  days: z.number(),
  plays: z.number(),
  streak: z.number().catch(0),
});
export type WeeklyEntry = z.infer<typeof weeklyEntry>;
export const weeklyBoard = z.object({ week: z.string(), entries: z.array(weeklyEntry) });

