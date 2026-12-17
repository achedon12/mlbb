import { ApplicationFlags, RESTJSONErrorCodes, Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { COLORS } from "../embeds/common.js";
import { type Locale } from "../i18n/index.js";
import { log } from "../log.js";
import { compareIds, countVotes, newEntries, pickWinner, roleChange, VOTE_EMOJI, type Entry, type Scored, type ThreadMessage } from "../community/challenge-entries.js";
import { challengeMarker, challengePost, threadName, winnerPost } from "../community/challenge-posts.js";
import { hintHeroes, pickChallenge, type HintHero, type HintRanking } from "../community/challenges.js";
import { eventView } from "../community/i18n.js";
import { applyRotation, ensureRole, type RoleApi } from "../community/roles.js";
import { challengeCloseDue, challengeCutoff, challengeOpenDue, voteOpenDue, voteResultsDue } from "../community/schedule.js";
import { endedPost, laneButtonId, resultsPost, votePost } from "../community/tier-vote.js";
import type { CommunityEventsApi } from "../site/community-events.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * The official server's monthly tier list vote and weekly challenge, from
 * the manager process over REST, only in the server named by
 * SUPPORT_GUILD_ID and only for the features whose channel is set.
 *
 * Every minute:
 * - tier list vote: on the 1st (Paris) the past month's results are posted
 *   and its vote post loses its buttons, then the new month's vote is posted;
 * - weekly challenge: on Monday the week's challenge is posted with a thread;
 *   every two minutes the thread's new image posts become entries (the bot
 *   adds its vote emoji under each); on Sunday evening the votes are counted,
 *   the winner announced and the role moved to them.
 *
 * Each post is claimed on the site first (a lease), and looked for among
 * the channel's recent messages before it is sent: a restart never posts
 * twice. A missing channel or permission is logged (once an hour) and
 * skipped; nothing here throws out of a round.
 */

const TICK_MS = 60_000;
/** The thread is read this often while the week's entries are open. */
const SCAN_MS = 2 * 60_000;
/** A warning repeated every minute would drown the log. */
const QUIET_MS = 60 * 60_000;
/** After Discord refused a channel for good, its feature waits this long before trying again. */
const BACKOFF_MS = 60 * 60_000;
/** Pages of 100 thread messages read in one scan, at most. */
const SCAN_PAGES = 20;
/** The official server speaks French; its dashboard setting wins. */
const FALLBACK_LOCALE: Locale = "fr";
export const CHALLENGE_ROLE_COLOR = COLORS.violet;

/** Discord refused for good (no access, channel or message gone); a site error never counts as one. */
const refused = (error: unknown) => Boolean(error && typeof error === "object" && "rawError" in error) && classifyError(error) === "forbidden";
const code = (error: unknown) => (error as { code?: unknown } | null)?.code;

interface RawMessage {
  id: string;
  author?: { id?: string };
  components?: { components?: { custom_id?: string }[] }[];
  embeds?: { url?: string }[];
}

/** What the manager asks Discord, over REST. */
export interface EventsDiscord {
  post(channelId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<{ id: string }>;
  edit(channelId: string, messageId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<void>;
  /** The channel's latest messages (50). */
  recent(channelId: string): Promise<RawMessage[]>;
  startThread(channelId: string, messageId: string, name: string): Promise<{ id: string }>;
  /** Up to 100 messages after `after`, in any order. */
  messagesAfter(channelId: string, after: string): Promise<ThreadMessage[]>;
  react(channelId: string, messageId: string, emoji: string): Promise<void>;
  /** Everyone who reacted with `emoji`. */
  reactors(channelId: string, messageId: string, emoji: string): Promise<string[]>;
  closeThread(threadId: string): Promise<void>;
  /** The application's flags (privileged intents). */
  appFlags(): Promise<number>;
}

export function restEventsDiscord(rest: REST): EventsDiscord {
  return {
    async post(channelId, body) {
      return (await rest.post(Routes.channelMessages(channelId), { body })) as { id: string };
    },
    async edit(channelId, messageId, body) {
      await rest.patch(Routes.channelMessage(channelId, messageId), { body });
    },
    async recent(channelId) {
      return (await rest.get(Routes.channelMessages(channelId), { query: new URLSearchParams({ limit: "50" }) })) as RawMessage[];
    },
    async startThread(channelId, messageId, name) {
      return (await rest.post(Routes.threads(channelId, messageId), { body: { name, auto_archive_duration: 10080 } })) as { id: string };
    },
    async messagesAfter(channelId, after) {
      return (await rest.get(Routes.channelMessages(channelId), { query: new URLSearchParams({ limit: "100", after }) })) as ThreadMessage[];
    },
    async react(channelId, messageId, emoji) {
      await rest.put(Routes.channelMessageOwnReaction(channelId, messageId, encodeURIComponent(emoji)));
    },
    async reactors(channelId, messageId, emoji) {
      const ids: string[] = [];
      let after: string | undefined;
      for (let page = 0; page < 20; page++) {
        const query = new URLSearchParams({ limit: "100", ...(after ? { after } : {}) });
        const users = (await rest.get(Routes.channelMessageReaction(channelId, messageId, encodeURIComponent(emoji)), { query })) as { id: string }[];
        ids.push(...users.map((u) => u.id));
        if (users.length < 100) break;
        after = users[users.length - 1]!.id;
      }
      return ids;
    },
    async closeThread(threadId) {
      await rest.patch(Routes.channel(threadId), { body: { archived: true, locked: true } });
    },
    async appFlags() {
      return ((await rest.get(Routes.currentApplication())) as { flags?: number }).flags ?? 0;
    },
  };
}

/** Can the bot read the attachments of members' messages? */
export function messageContentEnabled(flags: number): boolean {
  return (flags & (ApplicationFlags.GatewayMessageContent | ApplicationFlags.GatewayMessageContentLimited)) !== 0;
}

export interface TierVoteChallengeDeps {
  guildId: string;
  botId: string;
  api: CommunityEventsApi;
  discord: EventsDiscord;
  roles: RoleApi;
  locale: () => Promise<string | null>;
  /** Whether a channel belongs to the official server and the bot may use it. */
  ownsChannel: (channelId: string) => Promise<boolean>;
  /** The site's live statistics and heroes, for the challenges that name heroes. */
  stats: () => Promise<{ rankings: HintRanking[]; heroes: HintHero[] }>;
  siteUrl: string;
  voteChannelId?: string | undefined;
  challengeChannelId?: string | undefined;
  now?: () => number;
}

interface OpenWeek {
  week: string;
  threadId: string;
  lastMessageId: string | null;
  entered: Set<string>;
  scannedAt: number;
}

export class TierVoteChallengeManager {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private readonly warned = new Map<string, number>();
  private readonly backoff = new Map<string, number>();
  /** Steps known done, to ask the site once rather than every minute. */
  private readonly done = new Set<string>();
  private open: OpenWeek | null = null;
  private readonly now: () => number;

  constructor(private readonly deps: TierVoteChallengeDeps) {
    this.now = deps.now ?? Date.now;
  }

  start(): void {
    if (this.timer) return;
    if (!this.deps.voteChannelId && !this.deps.challengeChannelId) {
      log.info("community events off: neither TIER_VOTE_CHANNEL_ID nor WEEKLY_CHALLENGE_CHANNEL_ID is set");
      return;
    }
    if (this.deps.challengeChannelId) void this.checkIntent();
    this.timer = setInterval(() => void this.tick(), TICK_MS);
    this.timer.unref();
    void this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async checkIntent(): Promise<void> {
    try {
      if (!messageContentEnabled(await this.deps.discord.appFlags())) {
        log.warn(
          "Message Content Intent is off in the Discord developer portal: the weekly challenge cannot see the screenshots posted in its thread. Switch it on (Bot > Privileged Gateway Intents).",
        );
      }
    } catch (error) {
      log.warn("could not read the application's flags", { error: errorLabel(error) });
    }
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      if (this.deps.voteChannelId) await this.tierVote().catch((error: unknown) => this.warn("vote", "tier list vote round failed", error));
      if (this.deps.challengeChannelId) await this.challenge().catch((error: unknown) => this.warn("challenge", "weekly challenge round failed", error));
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

  private waiting(topic: string): boolean {
    return (this.backoff.get(topic) ?? 0) > this.now();
  }

  private async view(campaign: string) {
    const setting = await this.deps.locale().catch(() => null);
    const locale = (["en", "fr", "it", "es", "id"] as const).find((l) => l === setting) ?? FALLBACK_LOCALE;
    return eventView(locale, this.deps.siteUrl, campaign);
  }

  /** The channel, when it is the official server's and usable; else null, said once an hour. */
  private async usable(channelId: string, topic: string): Promise<string | null> {
    if (await this.deps.ownsChannel(channelId).catch(() => false)) return channelId;
    this.warn(`${topic}-channel`, `${topic}: channel not in the community server, or not usable by the bot`);
    return null;
  }

  /** The bot's own recent message matching, if any (a post made before a restart, not recorded). */
  private async findOwn(channelId: string, match: (m: RawMessage) => boolean): Promise<string | null> {
    const messages = await this.deps.discord.recent(channelId);
    return messages.find((m) => m.author?.id === this.deps.botId && match(m))?.id ?? null;
  }

  // ─────────────────────────────────────────────────────────────
  // Monthly tier list vote
  // ─────────────────────────────────────────────────────────────

  async tierVote(): Promise<void> {
    if (this.waiting("vote")) return;
    const now = this.now();
    const past = voteResultsDue(now);
    if (past && !this.done.has(`results:${past}`)) await this.voteResults(past);
    const month = voteOpenDue(now);
    if (month && !this.done.has(`vote:${month}`)) await this.voteOpen(month);
  }

  private async voteOpen(month: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.monthState(month);
    if (state?.opened) {
      this.done.add(`vote:${month}`);
      return;
    }
    const channelId = await this.usable(this.deps.voteChannelId!, "tier vote");
    if (!channelId) return;
    if (!(await api.claimMonth(month, "open"))) return;
    try {
      const marker = laneButtonId(month, "Gold");
      const existing = await this.findOwn(channelId, (m) => (m.components ?? []).some((row) => (row.components ?? []).some((c) => c.custom_id === marker)));
      const id = existing ?? (await discord.post(channelId, votePost(await this.view("tier-vote"), month))).id;
      await api.opened(month, channelId, id);
      this.done.add(`vote:${month}`);
      log.info("tier list vote posted", { month, found: Boolean(existing) });
    } catch (error) {
      await api.releaseMonth(month).catch(() => undefined);
      if (refused(error)) this.backoff.set("vote", this.now() + BACKOFF_MS);
      this.warn("vote-post", "tier list vote not posted, tried again later", error);
    }
  }

  private async voteResults(month: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.monthState(month);
    if (!state?.opened || state.closed) {
      this.done.add(`results:${month}`);
      return;
    }
    const channelId = await this.usable(state.channelId ?? this.deps.voteChannelId!, "tier vote");
    if (!channelId) return;
    if (!(await api.claimMonth(month, "close"))) return;
    try {
      const view = await this.view("tier-vote");
      const results = await api.results(month);
      const marker = `#${month}`;
      const existing = await this.findOwn(channelId, (m) => (m.embeds ?? []).some((e) => e.url?.endsWith(marker)));
      const id = existing ?? (await discord.post(channelId, resultsPost(view, results))).id;
      // The month's vote post loses its buttons; a post deleted or out of reach is no reason to stop.
      if (state.messageId && state.channelId) {
        await discord.edit(state.channelId, state.messageId, endedPost(view, month)).catch((error: unknown) => log.info("tier vote post not closed", { error: errorLabel(error) }));
      }
      await api.closedMonth(month, id);
      this.done.add(`results:${month}`);
      log.info("tier list vote results posted", { month, voters: results.voters });
    } catch (error) {
      await api.releaseMonth(month).catch(() => undefined);
      if (refused(error)) this.backoff.set("vote", this.now() + BACKOFF_MS);
      this.warn("vote-results", "tier list vote results not posted, tried again later", error);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Weekly challenge
  // ─────────────────────────────────────────────────────────────

  async challenge(): Promise<void> {
    if (this.waiting("challenge")) return;
    const now = this.now();
    const ending = challengeCloseDue(now);
    if (ending && !this.done.has(`close:${ending}`)) await this.challengeClose(ending);
    const week = challengeOpenDue(now);
    if (week && !this.done.has(`open:${week}`)) await this.challengeOpen(week);
    if (this.open && now < challengeCutoff(this.open.week) && now - this.open.scannedAt >= SCAN_MS) {
      await this.scan(this.open, challengeCutoff(this.open.week)).catch((error: unknown) => this.warn("challenge-scan", "challenge thread not read, tried again later", error));
    }
  }

  private remember(week: string, threadId: string | null, lastMessageId: string | null, entries: readonly { discordUserId: string }[]): void {
    this.done.add(`open:${week}`);
    this.open = threadId ? { week, threadId, lastMessageId, entered: new Set(entries.map((e) => e.discordUserId)), scannedAt: 0 } : null;
  }

  private async challengeOpen(week: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.challengeState(week);
    if (state.week?.opened) {
      this.remember(week, state.week.threadId, state.week.lastMessageId, state.entries);
      return;
    }
    const channelId = await this.usable(this.deps.challengeChannelId!, "challenge");
    if (!channelId) return;
    if (!(await api.claimWeek(week, "open"))) return;
    try {
      const view = await this.view("weekly-challenge");
      const challenge = pickChallenge(week, state.recent);
      let hints: string[] = [];
      if (challenge.hint) {
        try {
          const { rankings, heroes } = await this.deps.stats();
          hints = hintHeroes(challenge.hint, rankings, heroes);
        } catch (error) {
          log.info("challenge posted without hero ideas: statistics unavailable", { error: errorLabel(error) });
        }
      }
      const marker = challengeMarker(week);
      const existing = await this.findOwn(channelId, (m) => (m.embeds ?? []).some((e) => e.url?.endsWith(marker)));
      const messageId = existing ?? (await discord.post(channelId, challengePost(view, week, challenge.id, hints, view.t("events.challenge.role")))).id;
      const threadId = await this.thread(channelId, messageId, threadName(view, week));
      await api.openedWeek(week, { challengeId: challenge.id, channelId, messageId, threadId });
      this.remember(week, threadId, null, []);
      log.info("weekly challenge posted", { week, challenge: challenge.id, thread: Boolean(threadId) });
    } catch (error) {
      await api.releaseWeek(week).catch(() => undefined);
      if (refused(error)) this.backoff.set("challenge", this.now() + BACKOFF_MS);
      this.warn("challenge-post", "weekly challenge not posted, tried again later", error);
    }
  }

  /** The post's thread: created, or the one already there (a thread from a message has the message's id). */
  private async thread(channelId: string, messageId: string, name: string): Promise<string | null> {
    try {
      return (await this.deps.discord.startThread(channelId, messageId, name)).id;
    } catch (error) {
      if (code(error) === RESTJSONErrorCodes.ThreadAlreadyCreatedForMessage) return messageId;
      log.warn("challenge thread not created (Create Public Threads missing?)", { error: errorLabel(error) });
      return null;
    }
  }

  /** Reads the thread's new messages: image posts become entries, each gets the vote emoji. */
  private async scan(open: OpenWeek, cutoff: number): Promise<void> {
    const { api, discord } = this.deps;
    open.scannedAt = this.now();
    let cursor = open.lastMessageId ?? open.threadId;
    const found: Entry[] = [];
    for (let page = 0; page < SCAN_PAGES; page++) {
      const messages = await discord.messagesAfter(open.threadId, cursor);
      if (!messages.length) break;
      const entries = newEntries(messages, new Set([...open.entered, ...found.map((e) => e.discordUserId)]), cutoff);
      found.push(...entries);
      cursor = messages.map((m) => m.id).reduce((a, b) => (compareIds(a, b) >= 0 ? a : b));
      if (messages.length < 100) break;
    }
    if (!found.length && cursor === (open.lastMessageId ?? open.threadId)) return;
    const { accepted } = await api.addEntries(open.week, found, cursor === open.threadId ? null : cursor);
    open.lastMessageId = cursor === open.threadId ? open.lastMessageId : cursor;
    for (const e of found) open.entered.add(e.discordUserId);
    for (const messageId of accepted) {
      await discord.react(open.threadId, messageId, VOTE_EMOJI).catch((error: unknown) => this.warn("challenge-react", "vote emoji not added", error));
    }
    if (accepted.length) log.info("challenge entries", { week: open.week, added: accepted.length });
  }

  private async challengeClose(week: string): Promise<void> {
    const { api, discord, roles, guildId, botId } = this.deps;
    let state = await api.challengeState(week);
    if (!state.week?.opened || state.week.closed) {
      this.done.add(`close:${week}`);
      return;
    }
    if (!(await api.claimWeek(week, "close"))) return;
    const threadId = state.week.threadId;
    const postedIn = state.week.channelId;
    try {
      const view = await this.view("weekly-challenge");
      // The last entries before the cutoff, then the votes.
      if (threadId) {
        const open = this.open?.week === week ? this.open : { week, threadId, lastMessageId: state.week.lastMessageId, entered: new Set(state.entries.map((e) => e.discordUserId)), scannedAt: 0 };
        await this.scan(open, challengeCutoff(week)).catch((error: unknown) => log.info("challenge final scan failed", { error: errorLabel(error) }));
        state = await api.challengeState(week);
      }
      const scored: Scored[] = [];
      for (const entry of state.entries) {
        if (!threadId) break;
        try {
          const voters = await discord.reactors(threadId, entry.messageId, VOTE_EMOJI);
          scored.push({ ...entry, votes: countVotes(voters, entry.discordUserId, botId) });
        } catch (error) {
          // An entry deleted by its author no longer runs.
          if (code(error) !== RESTJSONErrorCodes.UnknownMessage) throw error;
        }
      }
      const winner = pickWinner(scored);

      // The role first: moving it again is harmless, so a failed post retried later costs nothing.
      const name = view.t("events.challenge.role").slice(0, 100);
      const role = await ensureRole(roles, guildId, state.role.roleId, { name, color: CHALLENGE_ROLE_COLOR }, "Weekly challenge");
      let holderId = state.role.holderId;
      if (role) {
        const after = await applyRotation(roles, guildId, role.id, roleChange(state.role.holderId, winner?.discordUserId ?? null), `Weekly challenge ${week}`);
        holderId = winner && after.holders.includes(winner.discordUserId) ? winner.discordUserId : (after.holders[0] ?? null);
      }

      const channelId = postedIn ?? this.deps.challengeChannelId!;
      if (await this.usable(channelId, "challenge")) {
        const marker = challengeMarker(`${week}-result`);
        const existing = await this.findOwn(channelId, (m) => (m.embeds ?? []).some((e) => e.url?.endsWith(marker)));
        if (!existing) {
          await discord.post(channelId, winnerPost(view, week, guildId, threadId, scored, winner, { name, id: role?.id ?? null }));
        }
      }
      if (threadId) await discord.closeThread(threadId).catch((error: unknown) => log.info("challenge thread not closed (Manage Threads missing?)", { error: errorLabel(error) }));
      await api.closedWeek(week, {
        votes: scored.map((e) => ({ messageId: e.messageId, votes: e.votes })),
        winner: winner ? { discordUserId: winner.discordUserId, messageId: winner.messageId, votes: winner.votes } : null,
        roleId: role?.id ?? state.role.roleId,
        holderId,
      });
      this.done.add(`close:${week}`);
      if (this.open?.week === week) this.open = null;
      log.info("weekly challenge closed", { week, entries: scored.length, winner: Boolean(winner) });
    } catch (error) {
      await api.releaseWeek(week).catch(() => undefined);
      if (refused(error)) this.backoff.set("challenge", this.now() + BACKOFF_MS);
      this.warn("challenge-close", "weekly challenge not closed, tried again later", error);
    }
  }
}
