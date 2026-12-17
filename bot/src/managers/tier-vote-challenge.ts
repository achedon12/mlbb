import { ApplicationFlags, RESTJSONErrorCodes, Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { COLORS, makeView } from "../embeds/common.js";
import { log } from "../log.js";
import { compareIds, countVotes, newEntries, pickWinner, roleChange, VOTE_EMOJI, type Entry, type Scored, type ThreadMessage } from "../community/challenge-entries.js";
import { challengeMarker, challengePost, threadName, winnerPost } from "../community/challenge-posts.js";
import { hintHeroes, pickChallenge, type HintHero, type HintRanking } from "../community/challenges.js";
import { applyRotation, ensureRole, type RoleApi } from "../community/roles.js";
import { challengeCloseDue, challengeCutoff, challengeOpenDue, voteOpenDue, voteResultsDue } from "../community/schedule.js";
import { endedPost, laneButtonId, resultsPost, votePost } from "../community/tier-vote.js";
import type { EventTarget } from "../site/community.js";
import type { CommunityEventsApi } from "../site/community-events.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * The monthly tier list vote and the weekly challenge, from the manager
 * process over REST, in every server that set their channel
 * (`/community events` or the dashboard).
 *
 * Every minute, one server after the other:
 * - tier list vote: on the 1st (Paris) the past month's results (the same
 *   for every server: the votes are counted together) are posted and the
 *   vote post loses its buttons, then the new month's vote is posted;
 * - weekly challenge: on Monday the week's challenge is posted with a thread;
 *   every two minutes the thread's new image posts become entries (the bot
 *   adds its vote emoji under each); on Sunday evening the votes are counted,
 *   the server's winner announced and its role moved to them.
 *
 * Each post is claimed on the site first (a lease per server), and looked
 * for among the channel's recent messages before it is sent: a restart
 * never posts twice. A server whose channel the bot cannot use waits an
 * hour; nothing here throws out of a round.
 */

const TICK_MS = 60_000;
/** The servers' lists are asked again this often. */
const LIST_MS = 10 * 60_000;
/** The thread is read this often while the week's entries are open. */
const SCAN_MS = 2 * 60_000;
/** A warning repeated every minute would drown the log. */
const QUIET_MS = 60 * 60_000;
/** After Discord refused a channel for good, its feature waits this long before trying again. */
const BACKOFF_MS = 60 * 60_000;
/** Pages of 100 thread messages read in one scan, at most. */
const SCAN_PAGES = 20;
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
  botId: string;
  api: CommunityEventsApi;
  discord: EventsDiscord;
  roles: RoleApi;
  /** The servers with a tier list vote channel, and with a weekly challenge channel. */
  voteTargets: () => Promise<EventTarget[]>;
  challengeTargets: () => Promise<EventTarget[]>;
  /** Whether a channel belongs to that server and the bot may use it. */
  ownsChannel: (guildId: string, channelId: string) => Promise<boolean>;
  /** The site's live statistics and heroes, for the challenges that name heroes. */
  stats: () => Promise<{ rankings: HintRanking[]; heroes: HintHero[] }>;
  siteUrl: string;
  now?: () => number;
}

interface OpenWeek {
  guildId: string;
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
  /** Steps known done (`step:period:server`), to ask the site once rather than every minute. */
  private readonly done = new Set<string>();
  /** Each server's week still taking entries. */
  private readonly open = new Map<string, OpenWeek>();
  private voteList: EventTarget[] = [];
  private challengeList: EventTarget[] = [];
  private listedAt = 0;
  private intentChecked = false;
  private readonly now: () => number;

  constructor(private readonly deps: TierVoteChallengeDeps) {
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

  private async checkIntent(): Promise<void> {
    this.intentChecked = true;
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
      if (this.now() - this.listedAt >= LIST_MS) {
        const [votes, challenges] = await Promise.all([this.deps.voteTargets(), this.deps.challengeTargets()]);
        this.voteList = votes;
        this.challengeList = challenges;
        this.listedAt = this.now();
        if (challenges.length && !this.intentChecked) void this.checkIntent();
      }
      for (const target of this.voteList) {
        await this.tierVote(target).catch((error: unknown) => this.warn(`vote-${target.guildId}`, "tier list vote round failed", error, target.guildId));
      }
      const listed = new Set(this.challengeList.map((t) => t.guildId));
      for (const guildId of this.open.keys()) if (!listed.has(guildId)) this.open.delete(guildId);
      for (const target of this.challengeList) {
        await this.challenge(target).catch((error: unknown) => this.warn(`challenge-${target.guildId}`, "weekly challenge round failed", error, target.guildId));
      }
    } catch (error) {
      this.warn("lists", "community events: servers not listed", error);
    } finally {
      this.running = false;
    }
  }

  private warn(topic: string, message: string, error?: unknown, guildId?: string): void {
    const last = this.warned.get(topic) ?? 0;
    if (this.now() - last < QUIET_MS) return;
    this.warned.set(topic, this.now());
    log.warn(message, { ...(guildId ? { guild: guildId } : {}), ...(error === undefined ? {} : { error: errorLabel(error) }) });
  }

  private waiting(topic: string): boolean {
    return (this.backoff.get(topic) ?? 0) > this.now();
  }

  private view(campaign: string) {
    return makeView(this.deps.siteUrl, campaign);
  }

  /** The channel, when it is that server's and usable; else null, said once an hour. */
  private async usable(guildId: string, channelId: string, topic: string): Promise<string | null> {
    if (await this.deps.ownsChannel(guildId, channelId).catch(() => false)) return channelId;
    this.warn(`${topic}-channel-${guildId}`, `${topic}: channel not usable by the bot`, undefined, guildId);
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

  async tierVote(target: EventTarget): Promise<void> {
    if (this.waiting(`vote:${target.guildId}`)) return;
    const now = this.now();
    const past = voteResultsDue(now);
    if (past && !this.done.has(`results:${past}:${target.guildId}`)) await this.voteResults(target, past);
    const month = voteOpenDue(now);
    if (month && !this.done.has(`vote:${month}:${target.guildId}`)) await this.voteOpen(target, month);
  }

  private async voteOpen({ guildId, channelId: wanted }: EventTarget, month: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.monthState(guildId, month);
    if (state?.opened) {
      this.done.add(`vote:${month}:${guildId}`);
      return;
    }
    const channelId = await this.usable(guildId, wanted, "tier vote");
    if (!channelId) return;
    if (!(await api.claimMonth(guildId, month, "open"))) return;
    try {
      const marker = laneButtonId(month, "Gold");
      const existing = await this.findOwn(channelId, (m) => (m.components ?? []).some((row) => (row.components ?? []).some((c) => c.custom_id === marker)));
      const id = existing ?? (await discord.post(channelId, votePost(this.view("tier-vote"), month))).id;
      await api.opened(guildId, month, channelId, id);
      this.done.add(`vote:${month}:${guildId}`);
      log.info("tier list vote posted", { guild: guildId, month, found: Boolean(existing) });
    } catch (error) {
      await api.releaseMonth(guildId, month).catch(() => undefined);
      if (refused(error)) this.backoff.set(`vote:${guildId}`, this.now() + BACKOFF_MS);
      this.warn(`vote-post-${guildId}`, "tier list vote not posted, tried again later", error, guildId);
    }
  }

  private async voteResults({ guildId, channelId: wanted }: EventTarget, month: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.monthState(guildId, month);
    if (!state?.opened || state.closed) {
      this.done.add(`results:${month}:${guildId}`);
      return;
    }
    const channelId = await this.usable(guildId, state.channelId ?? wanted, "tier vote");
    if (!channelId) return;
    if (!(await api.claimMonth(guildId, month, "close"))) return;
    try {
      const view = this.view("tier-vote");
      const results = await api.results(month);
      const marker = `#${month}`;
      const existing = await this.findOwn(channelId, (m) => (m.embeds ?? []).some((e) => e.url?.endsWith(marker)));
      const id = existing ?? (await discord.post(channelId, resultsPost(view, results))).id;
      // The month's vote post loses its buttons; a post deleted or out of reach is no reason to stop.
      if (state.messageId && state.channelId) {
        await discord.edit(state.channelId, state.messageId, endedPost(view, month)).catch((error: unknown) => log.info("tier vote post not closed", { error: errorLabel(error) }));
      }
      await api.closedMonth(guildId, month, id);
      this.done.add(`results:${month}:${guildId}`);
      log.info("tier list vote results posted", { guild: guildId, month, voters: results.voters });
    } catch (error) {
      await api.releaseMonth(guildId, month).catch(() => undefined);
      if (refused(error)) this.backoff.set(`vote:${guildId}`, this.now() + BACKOFF_MS);
      this.warn(`vote-results-${guildId}`, "tier list vote results not posted, tried again later", error, guildId);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Weekly challenge
  // ─────────────────────────────────────────────────────────────

  async challenge(target: EventTarget): Promise<void> {
    const { guildId } = target;
    if (this.waiting(`challenge:${guildId}`)) return;
    const now = this.now();
    const ending = challengeCloseDue(now);
    if (ending && !this.done.has(`close:${ending}:${guildId}`)) await this.challengeClose(target, ending);
    const week = challengeOpenDue(now);
    if (week && !this.done.has(`open:${week}:${guildId}`)) await this.challengeOpen(target, week);
    const open = this.open.get(guildId);
    if (open && now < challengeCutoff(open.week) && now - open.scannedAt >= SCAN_MS) {
      await this.scan(open, challengeCutoff(open.week)).catch((error: unknown) =>
        this.warn(`challenge-scan-${guildId}`, "challenge thread not read, tried again later", error, guildId),
      );
    }
  }

  private remember(guildId: string, week: string, threadId: string | null, lastMessageId: string | null, entries: readonly { discordUserId: string }[]): void {
    this.done.add(`open:${week}:${guildId}`);
    if (threadId) this.open.set(guildId, { guildId, week, threadId, lastMessageId, entered: new Set(entries.map((e) => e.discordUserId)), scannedAt: 0 });
    else this.open.delete(guildId);
  }

  private async challengeOpen({ guildId, channelId: wanted }: EventTarget, week: string): Promise<void> {
    const { api, discord } = this.deps;
    const state = await api.challengeState(guildId, week);
    if (state.week?.opened) {
      if (!state.week.closed) this.remember(guildId, week, state.week.threadId, state.week.lastMessageId, state.entries);
      else this.done.add(`open:${week}:${guildId}`);
      return;
    }
    const channelId = await this.usable(guildId, wanted, "challenge");
    if (!channelId) return;
    if (!(await api.claimWeek(guildId, week, "open"))) return;
    try {
      const view = this.view("weekly-challenge");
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
      await api.openedWeek(guildId, week, { challengeId: challenge.id, channelId, messageId, threadId });
      this.remember(guildId, week, threadId, null, []);
      log.info("weekly challenge posted", { guild: guildId, week, challenge: challenge.id, thread: Boolean(threadId) });
    } catch (error) {
      await api.releaseWeek(guildId, week).catch(() => undefined);
      if (refused(error)) this.backoff.set(`challenge:${guildId}`, this.now() + BACKOFF_MS);
      this.warn(`challenge-post-${guildId}`, "weekly challenge not posted, tried again later", error, guildId);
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
    const { accepted } = await api.addEntries(open.guildId, open.week, found, cursor === open.threadId ? null : cursor);
    open.lastMessageId = cursor === open.threadId ? open.lastMessageId : cursor;
    for (const e of found) open.entered.add(e.discordUserId);
    for (const messageId of accepted) {
      await discord.react(open.threadId, messageId, VOTE_EMOJI).catch((error: unknown) => this.warn("challenge-react", "vote emoji not added", error));
    }
    if (accepted.length) log.info("challenge entries", { guild: open.guildId, week: open.week, added: accepted.length });
  }

  private async challengeClose({ guildId, channelId: wanted }: EventTarget, week: string): Promise<void> {
    const { api, discord, roles, botId } = this.deps;
    let state = await api.challengeState(guildId, week);
    if (!state.week?.opened || state.week.closed) {
      this.done.add(`close:${week}:${guildId}`);
      return;
    }
    if (!(await api.claimWeek(guildId, week, "close"))) return;
    const threadId = state.week.threadId;
    const postedIn = state.week.channelId;
    try {
      const view = this.view("weekly-challenge");
      // The last entries before the cutoff, then the votes.
      if (threadId) {
        const held = this.open.get(guildId);
        const open =
          held?.week === week
            ? held
            : { guildId, week, threadId, lastMessageId: state.week.lastMessageId, entered: new Set(state.entries.map((e) => e.discordUserId)), scannedAt: 0 };
        await this.scan(open, challengeCutoff(week)).catch((error: unknown) => log.info("challenge final scan failed", { error: errorLabel(error) }));
        state = await api.challengeState(guildId, week);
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
      const role = winner || state.role.roleId ? await ensureRole(roles, guildId, state.role.roleId, { name, color: CHALLENGE_ROLE_COLOR }, "Weekly challenge") : null;
      let holderId = state.role.holderId;
      if (role) {
        const after = await applyRotation(roles, guildId, role.id, roleChange(state.role.holderId, winner?.discordUserId ?? null), `Weekly challenge ${week}`);
        holderId = winner && after.holders.includes(winner.discordUserId) ? winner.discordUserId : (after.holders[0] ?? null);
      }

      const channelId = postedIn ?? wanted;
      if (await this.usable(guildId, channelId, "challenge")) {
        const marker = challengeMarker(`${week}-result`);
        const existing = await this.findOwn(channelId, (m) => (m.embeds ?? []).some((e) => e.url?.endsWith(marker)));
        if (!existing) {
          await discord.post(channelId, winnerPost(view, week, guildId, threadId, scored, winner, { name, id: role?.id ?? null }));
        }
      }
      if (threadId) await discord.closeThread(threadId).catch((error: unknown) => log.info("challenge thread not closed (Manage Threads missing?)", { error: errorLabel(error) }));
      await api.closedWeek(guildId, week, {
        votes: scored.map((e) => ({ messageId: e.messageId, votes: e.votes })),
        winner: winner ? { discordUserId: winner.discordUserId, messageId: winner.messageId, votes: winner.votes } : null,
        roleId: role?.id ?? state.role.roleId,
        holderId,
      });
      this.done.add(`close:${week}:${guildId}`);
      if (this.open.get(guildId)?.week === week) this.open.delete(guildId);
      log.info("weekly challenge closed", { guild: guildId, week, entries: scored.length, winner: Boolean(winner) });
    } catch (error) {
      await api.releaseWeek(guildId, week).catch(() => undefined);
      if (refused(error)) this.backoff.set(`challenge:${guildId}`, this.now() + BACKOFF_MS);
      this.warn(`challenge-close-${guildId}`, "weekly challenge not closed, tried again later", error, guildId);
    }
  }
}
