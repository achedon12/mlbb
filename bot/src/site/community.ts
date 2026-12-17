import { z } from "zod";
import { TtlCache } from "../cache.js";
import { LFG_MAX_SLOTS, type LfgPost } from "../managers/lfg.js";
import { NotFoundError } from "./http.js";
import { anyBody, snowflake, unwrap } from "./schemas.js";

/**
 * The signed request of `SiteClient` (`internal-api.ts`), all this needs.
 * Kept as an interface so this file pulls nothing of discord.js: the site's
 * own tests run it against the real routes.
 */
export interface SiteRequester {
  request<T>(method: "GET" | "POST", path: string, schema: z.ZodType<T>, body?: unknown, timeoutMs?: number): Promise<T>;
}

/**
 * A server's community settings and open `/lfg` posts, on the site
 * (`/api/bot/guilds/:id/community`, `/api/bot/guilds/:id/lfg`). The bot
 * writes them (`/community`, the onboarding's roles, the posts) and so does
 * the dashboard, which asks the shard to forget its copy (`forget`).
 */

const ROLE_KEY = /^[a-z]{2,8}_[a-z0-9]{1,16}$/;

export const communitySettings = unwrap(
  z.object({
    lfgChannelId: snowflake.nullable().catch(null),
    lfgVoiceCategoryId: snowflake.nullable().catch(null),
    onboardingChannelId: snowflake.nullable().catch(null),
    onboardingDm: z.boolean().catch(false),
    // Unreadable entries dropped: the bot adopts those roles again by name.
    onboardingRoles: z
      .record(z.string(), z.unknown())
      .transform((map) =>
        Object.fromEntries(Object.entries(map).filter((e): e is [string, string] => ROLE_KEY.test(e[0]) && typeof e[1] === "string" && snowflake.safeParse(e[1]).success)),
      )
      .catch({}),
    // Absent from a site from before: off.
    predictionsChannelId: snowflake.nullable().catch(null),
    weeklyChampionsChannelId: snowflake.nullable().catch(null),
    tierVoteChannelId: snowflake.nullable().catch(null),
    weeklyChallengeChannelId: snowflake.nullable().catch(null),
  }),
);
export type CommunitySettings = z.infer<typeof communitySettings>;

export const DEFAULT_COMMUNITY: CommunitySettings = {
  lfgChannelId: null,
  lfgVoiceCategoryId: null,
  onboardingChannelId: null,
  onboardingDm: false,
  onboardingRoles: {},
  predictionsChannelId: null,
  weeklyChampionsChannelId: null,
  tierVoteChannelId: null,
  weeklyChallengeChannelId: null,
};

/** The community events' channels, as the site names its columns. */
export const EVENT_FEATURES = ["predictionsChannelId", "weeklyChampionsChannelId", "tierVoteChannelId", "weeklyChallengeChannelId"] as const;
export type EventFeature = (typeof EVENT_FEATURES)[number];

export type CommunityPatch = Partial<CommunitySettings>;

const word = z.string().regex(/^[a-z0-9-]{1,16}$/);

const storedPost = z.object({
  messageId: snowflake,
  channelId: snowflake,
  authorId: snowflake,
  mode: word,
  rank: word.nullable().catch(null),
  lane: word.nullable().catch(null),
  slots: z.number().int().min(1).max(LFG_MAX_SLOTS),
  note: z.string().max(200).nullable().catch(null),
  members: z.array(z.object({ id: snowflake, badge: snowflake.nullable().catch(null) })).min(1).max(LFG_MAX_SLOTS + 1),
  voiceChannelId: snowflake.nullable().catch(null),
  expiresAt: z.number().int().positive(),
});

/** Every open post of a server; an unreadable one dropped (it stays, closed by nobody: harmless). */
export const lfgPosts = unwrap(
  z.object({
    posts: z
      .array(z.unknown())
      .max(1_000)
      .transform((list) =>
        list.flatMap((p) => {
          const parsed = storedPost.safeParse(p);
          return parsed.success ? [parsed.data] : [];
        }),
      ),
  }),
);

const SETTINGS_TTL_MS = 2 * 60 * 1000;

const eventTargets = z.object({
  guilds: z
    .array(z.unknown())
    .transform((list) => list.flatMap((g) => {
      const parsed = z.object({ guildId: snowflake, channelId: snowflake }).safeParse(g);
      return parsed.success ? [parsed.data] : [];
    }))
    .catch([]),
});
export type EventTarget = { guildId: string; channelId: string };

/** The servers with a channel for this community event, for the manager's rounds. */
export async function eventTargetsOf(site: SiteRequester, feature: EventFeature): Promise<EventTarget[]> {
  return (await site.request("GET", `/api/bot/community/channels?feature=${feature}`, eventTargets)).guilds;
}

const activeGuilds = z.object({ lfg: z.array(snowflake).catch([]), tickets: z.array(snowflake).catch([]) });

/** The servers with open `/lfg` posts or tickets, read back after a restart. */
export function activeCommunityGuilds(site: SiteRequester): Promise<z.infer<typeof activeGuilds>> {
  return site.request("GET", "/api/bot/community/active", activeGuilds);
}

export class CommunityApi {
  private readonly cache = new TtlCache<CommunitySettings>(SETTINGS_TTL_MS, 5_000);

  constructor(private readonly site: SiteRequester) {}

  settings(guildId: string): Promise<CommunitySettings> {
    return this.cache.getOrLoad(guildId, async () => {
      try {
        return await this.site.request("GET", `/api/bot/guilds/${guildId}/community`, communitySettings);
      } catch (error) {
        if (error instanceof NotFoundError) return DEFAULT_COMMUNITY;
        throw error;
      }
    });
  }

  /** The dashboard saved this server: read again next time. */
  forget(guildId: string): void {
    this.cache.delete(guildId);
  }

  async update(guildId: string, patch: CommunityPatch): Promise<CommunitySettings> {
    const saved = await this.site.request("POST", `/api/bot/guilds/${guildId}/community`, communitySettings, patch);
    this.cache.set(guildId, saved);
    return saved;
  }

  async lfgList(guildId: string): Promise<LfgPost[]> {
    try {
      const { posts } = await this.site.request("GET", `/api/bot/guilds/${guildId}/lfg`, lfgPosts);
      return posts.map((p) => ({ ...p, guildId }));
    } catch (error) {
      if (error instanceof NotFoundError) return [];
      throw error;
    }
  }

  lfgSave(post: LfgPost): Promise<unknown> {
    const { guildId, ...rest } = post;
    return this.site.request("POST", `/api/bot/guilds/${guildId}/lfg`, anyBody, { post: rest });
  }

  lfgClose(guildId: string, messageId: string): Promise<unknown> {
    return this.site.request("POST", `/api/bot/guilds/${guildId}/lfg`, anyBody, { closed: messageId });
  }
}
