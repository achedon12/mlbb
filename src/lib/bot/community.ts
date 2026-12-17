import { z } from "zod";

/**
 * A server's community features, set by the bot (`/community`) or the
 * dashboard and used by the bot (`/lfg`, the welcome onboarding, the
 * community events): the channels it uses, the self-assignable roles it
 * keeps by id, and the open `/lfg` posts it persists across restarts. Pure
 * module, no database.
 */

const snowflake = z.string().regex(/^\d{17,20}$/);

/** Role keys: `lang_fr`, `lane_jungle`, `rank_epic`... the bot's own catalogue. */
const ROLE_KEY = /^[a-z]{2,8}_[a-z0-9]{1,16}$/;
/** Far above the bot's catalogue (5 languages, 5 lanes, 10 ranks). */
export const MAX_ONBOARDING_ROLES = 40;

const roleMap = z
  .record(z.string().regex(ROLE_KEY), snowflake)
  .refine((map) => Object.keys(map).length <= MAX_ONBOARDING_ROLES, "too many roles");

/** What the bot changes: only the fields it sends; `null` clears a channel. */
export const communityInput = z
  .object({
    lfgChannelId: snowflake.nullable().optional(),
    lfgVoiceCategoryId: snowflake.nullable().optional(),
    onboardingChannelId: snowflake.nullable().optional(),
    onboardingDm: z.boolean().optional(),
    onboardingRoles: roleMap.optional(),
    predictionsChannelId: snowflake.nullable().optional(),
    weeklyChampionsChannelId: snowflake.nullable().optional(),
    tierVoteChannelId: snowflake.nullable().optional(),
    weeklyChallengeChannelId: snowflake.nullable().optional(),
  })
  .strict();
export type CommunityInput = z.infer<typeof communityInput>;

/** The community events, each off while its channel is null. */
export const EVENT_CHANNEL_FIELDS = ["predictionsChannelId", "weeklyChampionsChannelId", "tierVoteChannelId", "weeklyChallengeChannelId"] as const;
export type EventChannelField = (typeof EVENT_CHANNEL_FIELDS)[number];

export type CommunityView = {
  lfgChannelId: string | null;
  lfgVoiceCategoryId: string | null;
  onboardingChannelId: string | null;
  onboardingDm: boolean;
  onboardingRoles: Record<string, string>;
} & Record<EventChannelField, string | null>;

/** The columns read here, as Prisma returns them. */
export type CommunityRow = {
  lfgChannelId: string | null;
  lfgVoiceCategoryId: string | null;
  onboardingChannelId: string | null;
  onboardingDm: boolean;
  onboardingRoles: unknown;
} & Partial<Record<EventChannelField, string | null>>;

/** A stored map that no longer reads (edited by hand): none, the bot adopts its roles again by name. */
export function communityView(row: CommunityRow | null): CommunityView {
  const roles = roleMap.safeParse(row?.onboardingRoles ?? {});
  return {
    lfgChannelId: row?.lfgChannelId ?? null,
    lfgVoiceCategoryId: row?.lfgVoiceCategoryId ?? null,
    onboardingChannelId: row?.onboardingChannelId ?? null,
    onboardingDm: row?.onboardingDm ?? false,
    onboardingRoles: roles.success ? roles.data : {},
    predictionsChannelId: row?.predictionsChannelId ?? null,
    weeklyChampionsChannelId: row?.weeklyChampionsChannelId ?? null,
    tierVoteChannelId: row?.tierVoteChannelId ?? null,
    weeklyChallengeChannelId: row?.weeklyChallengeChannelId ?? null,
  };
}

export type CommunityWrite = Partial<Omit<CommunityRow, "onboardingRoles"> & { onboardingRoles: Record<string, string> }>;

/** Only the fields sent, for an update (and the create of a server without settings yet). */
export function communityWrite(input: CommunityInput): CommunityWrite {
  const out: CommunityWrite = {};
  if (input.lfgChannelId !== undefined) out.lfgChannelId = input.lfgChannelId;
  if (input.lfgVoiceCategoryId !== undefined) out.lfgVoiceCategoryId = input.lfgVoiceCategoryId;
  if (input.onboardingChannelId !== undefined) out.onboardingChannelId = input.onboardingChannelId;
  if (input.onboardingDm !== undefined) out.onboardingDm = input.onboardingDm;
  if (input.onboardingRoles !== undefined) out.onboardingRoles = input.onboardingRoles;
  for (const field of EVENT_CHANNEL_FIELDS) if (input[field] !== undefined) out[field] = input[field];
  return out;
}

// ─── /lfg posts ────────────────────────────────────────────────────────

/** Members of a group: the author and up to four more. */
export const LFG_MAX_SLOTS = 4;
export const LFG_NOTE_MAX = 120;
/** Open posts per server: the bot allows one per author; a ceiling against a runaway. */
export const MAX_OPEN_LFG = 200;

const word = z.string().regex(/^[a-z0-9-]{1,16}$/);

export const lfgMember = z.object({ id: snowflake, badge: snowflake.nullable() }).strict();

export const lfgPostInput = z
  .object({
    messageId: snowflake,
    channelId: snowflake,
    authorId: snowflake,
    mode: word,
    rank: word.nullable(),
    lane: word.nullable(),
    slots: z.number().int().min(1).max(LFG_MAX_SLOTS),
    // `LFG_NOTE_MAX` characters, each up to two UTF-16 units.
    note: z.string().max(LFG_NOTE_MAX * 2).nullable(),
    members: z.array(lfgMember).min(1).max(LFG_MAX_SLOTS + 1),
    voiceChannelId: snowflake.nullable(),
    expiresAt: z.number().int().positive(),
  })
  .strict();
export type LfgPostInput = z.infer<typeof lfgPostInput>;

/** A post saved (open), or closed: forgotten. */
export const lfgSaveInput = z.union([
  z.object({ post: lfgPostInput }).strict(),
  z.object({ closed: snowflake }).strict(),
]);

/** A row as stored (only the fields read here). */
export interface LfgRow {
  messageId: string;
  channelId: string;
  authorId: string;
  mode: string;
  rank: string | null;
  lane: string | null;
  slots: number;
  note: string | null;
  members: unknown;
  voiceChannelId: string | null;
  expiresAt: Date;
}

/** What the bot reads back; a row whose members no longer read is dropped. */
export function lfgView(row: LfgRow): LfgPostInput | null {
  const members = z.array(lfgMember).min(1).max(LFG_MAX_SLOTS + 1).safeParse(row.members);
  if (!members.success) return null;
  return {
    messageId: row.messageId,
    channelId: row.channelId,
    authorId: row.authorId,
    mode: row.mode,
    rank: row.rank,
    lane: row.lane,
    slots: row.slots,
    note: row.note,
    members: members.data,
    voiceChannelId: row.voiceChannelId,
    expiresAt: row.expiresAt.getTime(),
  };
}

/** The row to write for a post. */
export const lfgRow = (guildId: string, post: LfgPostInput) => ({
  guildId,
  channelId: post.channelId,
  authorId: post.authorId,
  mode: post.mode,
  rank: post.rank,
  lane: post.lane,
  slots: post.slots,
  note: post.note,
  members: post.members,
  voiceChannelId: post.voiceChannelId,
  expiresAt: new Date(post.expiresAt),
});
