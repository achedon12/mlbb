import { Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { makeView } from "../embeds/common.js";
import { log } from "../log.js";
import { recapDue, recapMarker, recapPost, recapRange } from "../community/recap.js";
import type { PredictionsApi } from "../site/predictions.js";
import { recapKey, type RecapApi, type RecapTarget } from "../site/recap.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * The weekly recap, from the manager process over REST, in every server
 * that chose a channel with `/recap` (or the dashboard). Every minute it
 * checks whether a week's recap is due (Sunday 21:00 Paris, caught up until
 * Monday noon), then goes through the servers one by one.
 *
 * Each server's post is claimed on the site first (a community record, a
 * lease per server and week) and looked for among the channel's recent
 * messages before it is sent: a restart never posts twice. A missing
 * channel or permission is logged once an hour per server and skipped;
 * nothing here throws out of a round.
 */

const TICK_MS = 60_000;
/** The servers' list is asked again this often while a recap is due. */
const LIST_MS = 10 * 60_000;
/** A warning repeated every minute would drown the log. */
const QUIET_MS = 60 * 60_000;
/** After Discord refused a server's channel for good, wait this long before trying it again. */
const BACKOFF_MS = 60 * 60_000;

/** Discord refused for good (no access, channel gone); a site error never counts as one. */
const refused = (error: unknown) => Boolean(error && typeof error === "object" && "rawError" in error) && classifyError(error) === "forbidden";

interface RawMessage {
  id: string;
  author?: { id?: string };
  embeds?: { url?: string }[];
}

/** What the recap asks Discord, over REST. */
export interface RecapDiscord {
  post(channelId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<{ id: string }>;
  /** The channel's latest messages (50). */
  recent(channelId: string): Promise<RawMessage[]>;
  /** The server's approximate member count (no member list, no privileged intent). */
  memberCount(guildId: string): Promise<number>;
}

export function restRecapDiscord(rest: REST): RecapDiscord {
  return {
    async post(channelId, body) {
      return (await rest.post(Routes.channelMessages(channelId), { body })) as { id: string };
    },
    async recent(channelId) {
      return (await rest.get(Routes.channelMessages(channelId), { query: new URLSearchParams({ limit: "50" }) })) as RawMessage[];
    },
    async memberCount(guildId) {
      const guild = (await rest.get(Routes.guild(guildId), { query: new URLSearchParams({ with_counts: "true" }) })) as { approximate_member_count?: number };
      if (typeof guild.approximate_member_count !== "number") throw new Error("no member count");
      return guild.approximate_member_count;
    },
  };
}

export interface WeeklyRecapDeps {
  botId: string;
  records: Pick<PredictionsApi, "claim" | "done" | "release">;
  site: Pick<RecapApi, "guilds" | "recap">;
  discord: RecapDiscord;
  /** Whether a channel belongs to that server and the bot may post in it. */
  ownsChannel: (guildId: string, channelId: string) => Promise<boolean>;
  siteUrl: string;
  /** The servers with the weekly champions: their recap says when the podium comes. */
  championGuilds?: () => Promise<string[]>;
  now?: () => number;
}

export class WeeklyRecapManager {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  /** The week being posted, the servers done for it, and the list as last read. */
  private week: string | null = null;
  private readonly done = new Set<string>();
  private targets: RecapTarget[] = [];
  private champions = new Set<string>();
  private listedAt = 0;
  private readonly backoff = new Map<string, number>();
  private readonly warned = new Map<string, number>();
  private readonly now: () => number;

  constructor(private readonly deps: WeeklyRecapDeps) {
    this.now = deps.now ?? Date.now;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(), TICK_MS);
    this.timer.unref();
    void this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.round().catch((error: unknown) => this.warn("recap", "weekly recap round failed", error));
    } finally {
      this.running = false;
    }
  }

  private warn(topic: string, message: string, error?: unknown, extra: Record<string, unknown> = {}): void {
    const last = this.warned.get(topic) ?? 0;
    if (this.now() - last < QUIET_MS) return;
    this.warned.set(topic, this.now());
    log.warn(message, { ...extra, ...(error === undefined ? {} : { error: errorLabel(error) }) });
  }

  async round(): Promise<void> {
    const week = recapDue(this.now());
    if (!week) return;
    if (week !== this.week) {
      this.week = week;
      this.done.clear();
      this.listedAt = 0;
    }
    if (this.now() - this.listedAt >= LIST_MS) {
      this.targets = await this.deps.site.guilds();
      this.champions = new Set((await this.deps.championGuilds?.().catch(() => [])) ?? []);
      this.listedAt = this.now();
    }
    for (const target of this.targets) {
      if (this.done.has(target.guildId) || (this.backoff.get(target.guildId) ?? 0) > this.now()) continue;
      await this.post(week, target);
    }
  }

  private async post(week: string, { guildId, channelId }: RecapTarget): Promise<void> {
    const { records, discord, botId } = this.deps;
    if (!(await this.deps.ownsChannel(guildId, channelId).catch(() => false))) {
      this.warn(`channel-${guildId}`, "weekly recap: channel not usable by the bot", undefined, { guild: guildId });
      this.backoff.set(guildId, this.now() + BACKOFF_MS);
      return;
    }
    const key = recapKey(guildId, week);
    if (!(await records.claim(key))) {
      this.done.add(guildId);
      return;
    }
    try {
      const members = await discord.memberCount(guildId).catch(() => null);
      const marker = recapMarker(week);
      const recent = await discord.recent(channelId);
      const existing = recent.find((m) => m.author?.id === botId && (m.embeds ?? []).some((e) => e.url?.endsWith(marker)))?.id ?? null;
      let messageId = existing;
      if (!existing) {
        const { from, to } = recapRange(week, this.now());
        const recap = await this.deps.site.recap(guildId, week, from, to);
        const body = recapPost(makeView(this.deps.siteUrl, "weekly-recap"), week, recap, { champions: this.champions.has(guildId), members });
        messageId = (await discord.post(channelId, body)).id;
      }
      await records.done(key, { messageId, ...(members === null ? {} : { members }) });
      this.done.add(guildId);
      log.info("weekly recap posted", { guild: guildId, week, found: Boolean(existing) });
    } catch (error) {
      await records.release(key).catch(() => undefined);
      if (refused(error)) this.backoff.set(guildId, this.now() + BACKOFF_MS);
      this.warn(`post-${guildId}`, "weekly recap not posted, tried again later", error, { guild: guildId });
    }
  }
}
