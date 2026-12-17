import { Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { makeView } from "../embeds/common.js";
import { log } from "../log.js";
import { dayBoardPost, lockedPost, matchPost, oraclePost, resolvedPost, teamCustomId } from "../community/predictions.js";
import { applyRotation, ensureRole, type RoleApi } from "../community/roles.js";
import { champions, CHAMPION_COLOR, dueWeek, rotation, weeklyPost } from "../community/weekly.js";
import type { EventTarget } from "../site/community.js";
import type { BoardTask, GuildWork, PredictionsApi } from "../site/predictions.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * Esports predictions and the week's champions, from the manager process
 * over REST, in every server that set their channel (`/community events`
 * or the dashboard):
 *
 * - esports predictions: every minute the site says, per server, which
 *   matches to post, close and settle, and which leaderboards are due; the
 *   bot does it and reports back. Each post is claimed on the site first
 *   and looked for among the channel's recent messages before it is sent,
 *   and every leaderboard is claimed too: a restart never posts twice;
 * - the week's champions, on Monday morning (Paris): each server's daily
 *   games leaderboard of last week, and its champions' role moved to the
 *   new podium.
 *
 * One loop for every server, one server after the other (discord.js queues
 * the REST calls under Discord's rate limits). A server whose channel the
 * bot cannot use waits an hour; nothing here throws out of a round.
 */

const TICK_MS = 60_000;
/** The servers with a champions channel are asked again this often while the week is due. */
const LIST_MS = 10 * 60_000;
/** After Discord refused a server's channel for good, wait this long before trying it again. */
const BACKOFF_MS = 60 * 60_000;

/** Discord refused for good (no access, channel or message gone); a site error never counts as one. */
const refused = (error: unknown) => Boolean(error && typeof error === "object" && "rawError" in error) && classifyError(error) === "forbidden";
/** A warning repeated every minute would drown the log. */
const QUIET_MS = 60 * 60_000;

export interface MessageApi {
  post(channelId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<{ id: string }>;
  edit(channelId: string, messageId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<void>;
  /** The bot's own recent message carrying a component with this custom id, if any. */
  findByCustomId(channelId: string, customId: string): Promise<string | null>;
}

export function restMessages(rest: REST, botId: string): MessageApi {
  return {
    async post(channelId, body) {
      return (await rest.post(Routes.channelMessages(channelId), { body })) as { id: string };
    },
    async edit(channelId, messageId, body) {
      await rest.patch(Routes.channelMessage(channelId, messageId), { body });
    },
    async findByCustomId(channelId, customId) {
      const query = new URLSearchParams({ limit: "50" });
      const messages = (await rest.get(Routes.channelMessages(channelId), { query })) as {
        id: string;
        author?: { id?: string };
        components?: { components?: { custom_id?: string }[] }[];
      }[];
      const found = messages.find(
        (m) => m.author?.id === botId && (m.components ?? []).some((row) => (row.components ?? []).some((c) => c.custom_id === customId)),
      );
      return found?.id ?? null;
    },
  };
}

export interface CommunityEventsDeps {
  api: PredictionsApi;
  messages: MessageApi;
  roles: RoleApi;
  /** The servers with a weekly champions channel. */
  championTargets: () => Promise<EventTarget[]>;
  /** Whether a channel belongs to that server and the bot may post in it. */
  ownsChannel: (guildId: string, channelId: string) => Promise<boolean>;
  siteUrl: string;
  now?: () => number;
}

export class CommunityEvents {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  /** The week being handled, the servers done for it, and its server list as last read. */
  private week: string | null = null;
  private readonly weekDone = new Set<string>();
  private targets: EventTarget[] = [];
  private listedAt = 0;
  private readonly backoff = new Map<string, number>();
  private readonly warned = new Map<string, number>();
  private readonly now: () => number;

  constructor(private readonly deps: CommunityEventsDeps) {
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
      await this.predictions().catch((error: unknown) => this.warn("predictions", "predictions round failed", error));
      await this.weekly().catch((error: unknown) => this.warn("weekly", "weekly champions round failed", error));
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

  private waiting(key: string): boolean {
    return (this.backoff.get(key) ?? 0) > this.now();
  }

  /** The channel, when it is that server's and usable; else null, said once an hour. */
  private async usable(guildId: string, channelId: string | null, topic: string): Promise<string | null> {
    if (channelId && (await this.deps.ownsChannel(guildId, channelId).catch(() => false))) return channelId;
    this.warn(`${topic}-channel-${guildId}`, `${topic}: channel not usable by the bot`, undefined, { guild: guildId });
    this.backoff.set(`${topic}:${guildId}`, this.now() + BACKOFF_MS);
    return null;
  }

  // ─────────────────────────────────────────────────────────────
  // Predictions
  // ─────────────────────────────────────────────────────────────

  async predictions(): Promise<void> {
    const { guilds } = await this.deps.api.syncPredictions();
    for (const work of guilds) {
      if (this.waiting(`predictions:${work.guildId}`)) continue;
      await this.guildPredictions(work).catch((error: unknown) =>
        this.warn(`predictions-${work.guildId}`, "predictions round failed in a server", error, { guild: work.guildId }),
      );
    }
  }

  private async guildPredictions(work: GuildWork): Promise<void> {
    const { api, messages } = this.deps;
    const guildId = work.guildId;
    const view = makeView(this.deps.siteUrl, "predictions");

    // Closed and settled posts are edited where they were posted.
    for (const m of work.lock) {
      if (!m.channelId || !m.messageId) continue;
      if (await this.edit(m.channelId, m.messageId, lockedPost(view, m))) await api.markMatch(m.id, guildId, { locked: true });
    }
    for (const task of work.resolve) {
      if (!task.channelId || !task.messageId) continue;
      if (await this.edit(task.channelId, task.messageId, resolvedPost(view, task))) await api.markMatch(task.id, guildId, { resolved: true });
    }

    if (!work.post.length && !work.days.length && !work.oracle.length) return;
    const channelId = await this.usable(guildId, work.channelId, "predictions");
    if (!channelId) return;

    for (const m of work.post) {
      if (!(await api.claimPost(m.id, guildId))) continue;
      try {
        // Posted before a restart, not recorded: found, not posted again.
        const existing = await messages.findByCustomId(channelId, teamCustomId(m.id, 1));
        const id = existing ?? (await messages.post(channelId, matchPost(view, m))).id;
        await api.markMatch(m.id, guildId, { posted: { channelId, messageId: id } });
        if (!existing) log.info("prediction posted", { guild: guildId, match: m.id });
      } catch (error) {
        await api.releasePost(m.id, guildId).catch(() => undefined);
        // A channel the bot cannot use stops this server for an hour; anything else is tried next minute.
        this.warn(`predictions-post-${guildId}`, "prediction not posted", error, { guild: guildId });
        if (refused(error)) {
          this.backoff.set(`predictions:${guildId}`, this.now() + BACKOFF_MS);
          return;
        }
      }
    }

    for (const task of work.days) await this.once(task.key, () => messages.post(channelId, dayBoardPost(view, task)).then(() => ({})));
    for (const task of work.oracle) {
      await this.once(task.key, async () => {
        const name = view.t("community.predictions.oracleRole", { tournament: task.tournament }).slice(0, 100);
        const roleId = await this.giveOracle(guildId, task, name);
        await messages.post(channelId, oraclePost(view, task, name, roleId));
        return { roleId, winners: (task.winners ?? []).map((w) => w.discordUserId) };
      });
    }
  }

  /** Edits a post; true when done, or when the post is gone (nothing left to edit). */
  private async edit(channelId: string, messageId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<boolean> {
    try {
      await this.deps.messages.edit(channelId, messageId, body);
      return true;
    } catch (error) {
      if (refused(error)) {
        log.warn("prediction post not editable, skipped", { error: errorLabel(error) });
        return true;
      }
      this.warn("predictions-edit", "prediction post not edited, tried again next minute", error);
      return false;
    }
  }

  /**
   * Runs a one-off post once: claimed on the site first, marked done with
   * what it returns. A failure releases it (tried again next minute), except
   * a channel the bot cannot use (given up, said in the log).
   */
  private async once(key: string, work: () => Promise<Record<string, unknown>>): Promise<void> {
    const { api } = this.deps;
    if (!(await api.claim(key))) return;
    try {
      await api.done(key, await work());
      log.info("community post sent", { key });
    } catch (error) {
      if (refused(error)) {
        log.warn("community post not sent, given up", { key, error: errorLabel(error) });
        await api.done(key, { skipped: true });
      } else {
        this.warn(`once-${key}`, "community post not sent, tried again later", error);
        await api.release(key).catch(() => undefined);
      }
    }
  }

  /** The tournament's Oracle role in that server, created if missing, given to the winners; its id, or null. */
  private async giveOracle(guildId: string, task: BoardTask, name: string): Promise<string | null> {
    const { api, roles } = this.deps;
    const winners = (task.winners ?? []).map((w) => w.discordUserId);
    if (!winners.length) return null;
    const key = `role:oracle:${guildId}:${task.slug}`.slice(0, 200);
    const remembered = await api.record(key);
    const rememberedId = typeof remembered?.data.roleId === "string" ? remembered.data.roleId : null;
    const role = await ensureRole(roles, guildId, rememberedId, { name, color: CHAMPION_COLOR }, `Predictions: ${task.tournament}`);
    if (!role) return null;
    await api.done(key, { roleId: role.id });
    await applyRotation(roles, guildId, role.id, { add: winners, remove: [], keep: [] }, `Predictions: ${task.tournament}`);
    return role.id;
  }

  // ─────────────────────────────────────────────────────────────
  // The week's champions
  // ─────────────────────────────────────────────────────────────

  async weekly(): Promise<void> {
    const week = dueWeek(this.now());
    if (!week) return;
    if (week !== this.week) {
      this.week = week;
      this.weekDone.clear();
      this.listedAt = 0;
    }
    if (this.now() - this.listedAt >= LIST_MS) {
      this.targets = await this.deps.championTargets();
      this.listedAt = this.now();
    }
    for (const target of this.targets) {
      if (this.weekDone.has(target.guildId) || this.waiting(`weekly:${target.guildId}`)) continue;
      await this.weeklyIn(week, target);
    }
  }

  private async weeklyIn(week: string, { guildId, channelId: wanted }: EventTarget): Promise<void> {
    const { api, roles } = this.deps;
    const channelId = await this.usable(guildId, wanted, "weekly");
    if (!channelId) return;
    const key = `weekly:${guildId}:${week}`;
    if (!(await api.claim(key))) {
      this.weekDone.add(guildId);
      return;
    }
    try {
      const view = makeView(this.deps.siteUrl, "weekly-champions");
      const board = await api.weekly(guildId, week);
      const winners = champions(board.entries);
      const name = view.t("community.weekly.role").slice(0, 100);

      // The role first: moving it again is harmless, so a failed post retried later costs nothing.
      const roleKey = `role:weekly:${guildId}`;
      const remembered = await api.record(roleKey);
      const rememberedId = typeof remembered?.data.roleId === "string" ? remembered.data.roleId : null;
      const holders = Array.isArray(remembered?.data.holders) ? remembered.data.holders.filter((x): x is string => typeof x === "string") : [];
      const role = winners.length || rememberedId ? await ensureRole(roles, guildId, rememberedId, { name, color: CHAMPION_COLOR }, "Weekly champions") : null;
      if (role) {
        const change = rotation(holders, winners.map((w) => w.discordUserId));
        const after = await applyRotation(roles, guildId, role.id, change, `Weekly champions ${week}`);
        await api.done(roleKey, { roleId: role.id, holders: after.holders });
      }

      await this.deps.messages.post(channelId, weeklyPost(view, week, board.entries, winners, { name, id: role?.id ?? null }));
      await api.done(key, { winners: winners.map((w) => w.discordUserId) });
      this.weekDone.add(guildId);
      log.info("weekly champions done", { guild: guildId, week, champions: winners.length });
    } catch (error) {
      if (refused(error)) {
        log.warn("weekly champions not posted, given up", { guild: guildId, week, error: errorLabel(error) });
        await api.done(key, { skipped: true }).catch(() => undefined);
        this.weekDone.add(guildId);
      } else {
        this.warn(`weekly-${guildId}`, "weekly champions failed, tried again later", error, { guild: guildId });
        await api.release(key).catch(() => undefined);
      }
    }
  }
}
