import { Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { makeView } from "../embeds/common.js";
import { isLocale, type Locale } from "../i18n/index.js";
import { log } from "../log.js";
import { dayBoardPost, lockedPost, matchPost, oraclePost, resolvedPost, teamCustomId } from "../community/predictions.js";
import { applyRotation, ensureRole, type RoleApi } from "../community/roles.js";
import { champions, CHAMPION_COLOR, dueWeek, rotation, weeklyPost } from "../community/weekly.js";
import type { BoardTask, PredictionsApi } from "../site/predictions.js";
import type { GuildSettings } from "../site/schemas.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * The official server's community features, from the manager process over
 * REST, only in the server named by SUPPORT_GUILD_ID:
 *
 * - esports predictions: every minute the site says which matches to post,
 *   close and settle, and which leaderboards are due; the bot does it and
 *   reports back. A post is looked for among the channel's recent messages
 *   before it is sent, and every leaderboard is claimed on the site first:
 *   a restart never posts twice;
 * - the week's champions, on Monday morning (Paris): last week's daily games
 *   leaderboard, and the champions' role moved to the new podium.
 *
 * A missing channel, permission or role is logged and skipped; nothing here
 * throws out of a round.
 */

const TICK_MS = 60_000;

/** Discord refused for good (no access, channel or message gone); a site error never counts as one. */
const refused = (error: unknown) => Boolean(error && typeof error === "object" && "rawError" in error) && classifyError(error) === "forbidden";
/** The official server speaks French; its dashboard setting wins. */
const FALLBACK_LOCALE: Locale = "fr";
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
  guildId: string;
  api: PredictionsApi;
  messages: MessageApi;
  roles: RoleApi;
  settings: () => Promise<GuildSettings>;
  /** Whether a channel belongs to the official server and the bot may use it. */
  ownsChannel: (channelId: string) => Promise<boolean>;
  siteUrl: string;
  predictionsChannelId?: string | undefined;
  weeklyChannelId?: string | undefined;
  now?: () => number;
}

export class CommunityEvents {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  /** The week already done, to ask the site once a week rather than every minute. */
  private weekDone: string | null = null;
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

  private warn(topic: string, message: string, error?: unknown): void {
    const last = this.warned.get(topic) ?? 0;
    if (this.now() - last < QUIET_MS) return;
    this.warned.set(topic, this.now());
    log.warn(message, error === undefined ? undefined : { error: errorLabel(error) });
  }

  private async locale(settings: GuildSettings): Promise<Locale> {
    return isLocale(settings.locale) ? settings.locale : FALLBACK_LOCALE;
  }

  /** The channel, when it is the official server's and usable; else null, said once an hour. */
  private async usable(channelId: string | null | undefined, topic: string): Promise<string | null> {
    if (!channelId) {
      this.warn(`${topic}-channel`, `${topic}: no channel set in the community server`);
      return null;
    }
    if (!(await this.deps.ownsChannel(channelId).catch(() => false))) {
      this.warn(`${topic}-channel`, `${topic}: channel not in the community server, or not usable by the bot`);
      return null;
    }
    return channelId;
  }

  // ─────────────────────────────────────────────────────────────
  // Predictions
  // ─────────────────────────────────────────────────────────────

  async predictions(): Promise<void> {
    const { api, messages } = this.deps;
    const work = await api.syncPredictions();
    if (!work.post.length && !work.lock.length && !work.resolve.length && !work.days.length && !work.oracle.length) return;
    const settings = await this.deps.settings();
    const view = makeView(await this.locale(settings), this.deps.siteUrl, "predictions");

    // Closed and settled posts are edited where they were posted.
    for (const m of work.lock) {
      if (!m.channelId || !m.messageId) continue;
      if (await this.edit(m.channelId, m.messageId, lockedPost(view, m))) await api.markMatch(m.id, { locked: true });
    }
    for (const task of work.resolve) {
      if (!task.channelId || !task.messageId) continue;
      if (await this.edit(task.channelId, task.messageId, resolvedPost(view, task))) await api.markMatch(task.id, { resolved: true });
    }

    if (!work.post.length && !work.days.length && !work.oracle.length) return;
    const channelId = await this.usable(this.deps.predictionsChannelId ?? settings.announcements.esports.channelId, "predictions");
    if (!channelId) return;

    for (const m of work.post) {
      try {
        // Posted before a restart, not recorded: found, not posted again.
        const existing = await messages.findByCustomId(channelId, teamCustomId(m.id, 1));
        const id = existing ?? (await messages.post(channelId, matchPost(view, m))).id;
        await api.markMatch(m.id, { posted: { channelId, messageId: id } });
        if (!existing) log.info("prediction posted", { match: m.id });
      } catch (error) {
        // A channel the bot cannot use stops the round; anything else is tried next minute.
        this.warn("predictions-post", "prediction not posted", error);
        if (refused(error)) return;
      }
    }

    for (const task of work.days) await this.once(task.key, () => messages.post(channelId, dayBoardPost(view, task)).then(() => ({})));
    for (const task of work.oracle) {
      await this.once(task.key, async () => {
        const name = view.t("community.predictions.oracleRole", { tournament: task.tournament }).slice(0, 100);
        const roleId = await this.giveOracle(task, name);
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

  /** The tournament's Oracle role, created if missing, given to the winners; its id, or null. */
  private async giveOracle(task: BoardTask, name: string): Promise<string | null> {
    const { api, roles, guildId } = this.deps;
    const winners = (task.winners ?? []).map((w) => w.discordUserId);
    if (!winners.length) return null;
    const key = `role:oracle:${task.slug}`.slice(0, 120);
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
    if (!week || week === this.weekDone) return;
    const { api, roles, guildId } = this.deps;
    const key = `weekly:${week}`;
    if (!(await api.claim(key))) {
      this.weekDone = week;
      return;
    }
    try {
      const settings = await this.deps.settings();
      const view = makeView(await this.locale(settings), this.deps.siteUrl, "weekly-champions");
      const board = await api.weekly(guildId, week);
      const winners = champions(board.entries);
      const name = view.t("community.weekly.role").slice(0, 100);

      // The role first: moving it again is harmless, so a failed post retried later costs nothing.
      const remembered = await api.record("role:weekly");
      const rememberedId = typeof remembered?.data.roleId === "string" ? remembered.data.roleId : null;
      const holders = Array.isArray(remembered?.data.holders) ? remembered.data.holders.filter((x): x is string => typeof x === "string") : [];
      const role = await ensureRole(roles, guildId, rememberedId, { name, color: CHAMPION_COLOR }, "Weekly champions");
      if (role) {
        const change = rotation(holders, winners.map((w) => w.discordUserId));
        const after = await applyRotation(roles, guildId, role.id, change, `Weekly champions ${week}`);
        await api.done("role:weekly", { roleId: role.id, holders: after.holders });
      }

      const channelId = await this.usable(this.deps.weeklyChannelId ?? settings.dailyMlbbdleChannelId ?? settings.dailyQuizChannelId, "weekly");
      if (channelId) await this.deps.messages.post(channelId, weeklyPost(view, week, board.entries, winners, { name, id: role?.id ?? null }));
      await api.done(key, { winners: winners.map((w) => w.discordUserId) });
      this.weekDone = week;
      log.info("weekly champions done", { week, champions: winners.length });
    } catch (error) {
      if (refused(error)) {
        log.warn("weekly champions not posted, given up", { week, error: errorLabel(error) });
        await api.done(key, { skipped: true }).catch(() => undefined);
        this.weekDone = week;
      } else {
        this.warn("weekly", "weekly champions failed, tried again later", error);
        await api.release(key).catch(() => undefined);
      }
    }
  }
}
