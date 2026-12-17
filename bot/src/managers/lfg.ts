import { log } from "../log.js";

/**
 * `/lfg` ("looking for group"), in the official server only: a member posts
 * what they want to play (mode, rank, the role wanted, how many players),
 * the others join with a button, and the post closes itself once full,
 * after `LFG_TTL_MS`, or when its author (or a moderator) closes it.
 *
 * The rules are pure functions below, tested without Discord. The manager
 * keeps the open posts in memory, one change at a time per post, and
 * persists each change on the site (`LfgStore`) so that after a restart it
 * goes on with the open ones and closes the expired ones. Discord is
 * reached through `LfgDeps.edit` (re-rendering a post's message).
 */

export const LFG_MODES = ["ranked", "classic", "brawl", "custom", "arcade"] as const;
export type LfgMode = (typeof LFG_MODES)[number];
export const LFG_RANKS = ["warrior", "elite", "master", "grandmaster", "epic", "legend", "mythic", "honor", "glory", "immortal"] as const;
export type LfgRank = (typeof LFG_RANKS)[number];
export const LFG_LANES = ["any", "gold", "exp", "mid", "jungle", "roam"] as const;
export type LfgLane = (typeof LFG_LANES)[number];

/** Players wanted besides the author: a full MLBB team is five. */
export const LFG_MIN_SLOTS = 1;
export const LFG_MAX_SLOTS = 4;
export const LFG_NOTE_MAX = 120;
/** An open post closes itself after this. */
export const LFG_TTL_MS = 60 * 60 * 1000;
/** Posts a member may open in the window (one open at a time besides). */
export const LFG_CREATE_MAX = 3;
export const LFG_CREATE_WINDOW_MS = 10 * 60 * 1000;
/** Button clicks per member in the window. */
export const LFG_CLICK_MAX = 8;
export const LFG_CLICK_WINDOW_MS = 30_000;

export interface LfgMember {
  id: string;
  /** A role shown next to them (their rank or lane), or null. */
  badge: string | null;
}

export interface LfgPost {
  messageId: string;
  guildId: string;
  channelId: string;
  authorId: string;
  mode: string;
  rank: string | null;
  lane: string | null;
  /** Players wanted besides the author. */
  slots: number;
  note: string | null;
  /** The author first. */
  members: LfgMember[];
  voiceChannelId: string | null;
  /** Epoch milliseconds. */
  expiresAt: number;
}

export type LfgCloseReason = "full" | "expired" | "author" | "moderator";

// ─── Pure rules ────────────────────────────────────────────────────────

/** Slots still free. */
export const openSlots = (post: Pick<LfgPost, "slots" | "members">): number => Math.max(0, post.slots + 1 - post.members.length);
export const isFull = (post: Pick<LfgPost, "slots" | "members">): boolean => openSlots(post) === 0;
export const isExpired = (post: Pick<LfgPost, "expiresAt">, now: number): boolean => now >= post.expiresAt;
export const isMember = (post: Pick<LfgPost, "members">, userId: string): boolean => post.members.some((m) => m.id === userId);

/** A slot count as Discord's option sent it, held to 1–4. */
export function clampSlots(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return LFG_MAX_SLOTS;
  return Math.min(LFG_MAX_SLOTS, Math.max(LFG_MIN_SLOTS, Math.trunc(value)));
}

// A zero-width space after the @ breaks a mention while the text reads the same.
const BREAK = "@\u200b";

/**
 * The author's note, safe to show: one line, no control characters, no
 * mention of any kind (user, role, channel, @everyone / @here), no masked
 * link, at most `LFG_NOTE_MAX` characters. Blank: none. The message is
 * also sent with every mention turned off; this keeps the text itself clean.
 */
export function sanitizeNote(text: string | null | undefined): string | null {
  if (!text) return null;
  const clean = text
    // eslint-disable-next-line no-control-regex -- stripping them is the point
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ")
    .replace(/<(?:@[!&]?|#)\d+>/g, "")
    .replace(/<\/[^>]{1,64}>/g, "")
    .replace(/@(everyone|here)/gi, `${BREAK}$1`)
    .replace(/\]\(/g, "] (")
    .replace(/\s+/g, " ")
    .trim();
  return [...clean].slice(0, LFG_NOTE_MAX).join("").trim() || null;
}

export interface NewLfg {
  messageId: string;
  guildId: string;
  channelId: string;
  author: LfgMember;
  mode: string;
  rank: string | null;
  lane: string | null;
  slots: number;
  note: string | null;
}

export function createLfg(input: NewLfg, now: number, ttlMs = LFG_TTL_MS): LfgPost {
  return {
    messageId: input.messageId,
    guildId: input.guildId,
    channelId: input.channelId,
    authorId: input.author.id,
    mode: input.mode,
    rank: input.rank,
    lane: input.lane,
    slots: clampSlots(input.slots),
    note: sanitizeNote(input.note),
    members: [input.author],
    voiceChannelId: null,
    expiresAt: now + ttlMs,
  };
}

export type LfgRefusal = "closed" | "expired" | "author" | "already" | "full" | "not_member" | "not_allowed";

export type LfgStep = { ok: true; post: LfgPost; closed: LfgCloseReason | null } | { ok: false; reason: LfgRefusal };

/** A member joins: the post closes itself when that fills it. */
export function joinLfg(post: LfgPost, member: LfgMember, now: number): LfgStep {
  if (isExpired(post, now)) return { ok: false, reason: "expired" };
  if (member.id === post.authorId) return { ok: false, reason: "author" };
  if (isMember(post, member.id)) return { ok: false, reason: "already" };
  if (isFull(post)) return { ok: false, reason: "full" };
  const next = { ...post, members: [...post.members, member] };
  return { ok: true, post: next, closed: isFull(next) ? "full" : null };
}

/** A member leaves. The author closes their post instead. */
export function leaveLfg(post: LfgPost, userId: string, now: number): LfgStep {
  if (isExpired(post, now)) return { ok: false, reason: "expired" };
  if (userId === post.authorId) return { ok: false, reason: "author" };
  if (!isMember(post, userId)) return { ok: false, reason: "not_member" };
  return { ok: true, post: { ...post, members: post.members.filter((m) => m.id !== userId) }, closed: null };
}

/** Its author, or a moderator (Manage Messages), closes the post. */
export function closeLfg(post: LfgPost, userId: string, moderator: boolean): LfgStep {
  if (userId === post.authorId) return { ok: true, post, closed: "author" };
  if (moderator) return { ok: true, post, closed: "moderator" };
  return { ok: false, reason: "not_allowed" };
}

/** Members of the group may ask for its voice channel. */
export const mayOpenVoice = (post: LfgPost, userId: string): boolean => isMember(post, userId);

// ─── The manager ───────────────────────────────────────────────────────

/** Where open posts are kept (the site). */
export interface LfgStore {
  list(guildId: string): Promise<LfgPost[]>;
  save(post: LfgPost): Promise<unknown>;
  close(guildId: string, messageId: string): Promise<unknown>;
}

export type EditResult = "ok" | "gone" | "failed";

/** Shows a post as it now stands; `closed` set, as closed, without its buttons. */
export type Render = (post: LfgPost, closed: LfgCloseReason | null) => Promise<EditResult>;

export interface LfgDeps {
  store: LfgStore | null;
  /** Edits the post's message (the timer and the restart, when no interaction is at hand). */
  edit: Render;
  now?: () => number;
}

export type LfgOutcome = LfgStep | { ok: false; reason: "unknown" };

export class LfgManager {
  private readonly posts = new Map<string, LfgPost>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  /** One change at a time per post: two members clicking "join" for the last slot. */
  private readonly locks = new Map<string, Promise<unknown>>();
  private readonly now: () => number;

  constructor(private readonly deps: LfgDeps) {
    this.now = deps.now ?? Date.now;
  }

  get open(): ReadonlyMap<string, LfgPost> {
    return this.posts;
  }

  /** The open post of this author in this server, if any. */
  openBy(guildId: string, authorId: string): LfgPost | null {
    for (const post of this.posts.values()) if (post.guildId === guildId && post.authorId === authorId) return post;
    return null;
  }

  /** A post just sent: kept, persisted, and closed by its timer. */
  async add(post: LfgPost): Promise<void> {
    this.posts.set(post.messageId, post);
    this.schedule(post);
    await this.persist(post);
  }

  join(messageId: string, member: LfgMember, render: Render): Promise<LfgOutcome> {
    return this.step(messageId, render, (post) => joinLfg(post, member, this.now()));
  }

  leave(messageId: string, userId: string, render: Render): Promise<LfgOutcome> {
    return this.step(messageId, render, (post) => leaveLfg(post, userId, this.now()));
  }

  close(messageId: string, userId: string, moderator: boolean, render: Render): Promise<LfgOutcome> {
    return this.step(messageId, render, (post) => closeLfg(post, userId, moderator));
  }

  /**
   * The group's voice channel: the one it has, or `create()`'s, recorded on
   * the post. Null: none could be made (permissions, the category full).
   */
  voice(
    messageId: string,
    userId: string,
    exists: (channelId: string) => boolean,
    create: (post: LfgPost) => Promise<string | null>,
    render: Render,
  ): Promise<{ ok: true; channelId: string | null; created: boolean } | { ok: false; reason: LfgRefusal | "unknown" }> {
    return this.locked(messageId, async () => {
      const post = this.posts.get(messageId);
      if (!post) return { ok: false, reason: "unknown" } as const;
      if (isExpired(post, this.now())) {
        await this.finish(post, "expired", this.deps.edit);
        return { ok: false, reason: "expired" } as const;
      }
      if (!mayOpenVoice(post, userId)) return { ok: false, reason: "not_member" } as const;
      if (post.voiceChannelId && exists(post.voiceChannelId)) return { ok: true, channelId: post.voiceChannelId, created: false } as const;
      const channelId = await create(post);
      if (!channelId) return { ok: true, channelId: null, created: false } as const;
      const next = { ...post, voiceChannelId: channelId };
      this.posts.set(messageId, next);
      await this.persist(next);
      await this.show(render, next, null);
      return { ok: true, channelId, created: true } as const;
    });
  }

  /**
   * After the shard is ready: the server's stored posts, the expired ones
   * closed (their message edited, then forgotten), the others watched again.
   * Null without a store; throws when the site cannot be read, for the
   * caller to try again (`retryStartup`): nothing was changed then.
   */
  async restore(guildId: string): Promise<{ restored: number; closed: number } | null> {
    const store = this.deps.store;
    if (!store) return null;
    const stored = await store.list(guildId);
    let restored = 0;
    let closed = 0;
    for (const post of stored) {
      if (post.guildId !== guildId || this.posts.has(post.messageId)) continue;
      if (isExpired(post, this.now()) || isFull(post)) {
        closed += 1;
        await this.locked(post.messageId, () => this.finish(post, isFull(post) ? "full" : "expired", this.deps.edit));
        continue;
      }
      restored += 1;
      this.posts.set(post.messageId, post);
      this.schedule(post);
    }
    if (restored || closed) log.info("lfg posts restored", { restored, closed });
    return { restored, closed };
  }

  /** The message was deleted (by anyone): the post is forgotten. */
  messageDeleted(messageId: string): void {
    const post = this.posts.get(messageId);
    if (!post) return;
    this.drop(messageId);
    void this.deps.store?.close(post.guildId, messageId).catch((error: unknown) => log.warn("lfg post not forgotten", { error }));
  }

  stop(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }

  /** Runs a timer's work at once, for the tests. */
  async expireNow(messageId: string): Promise<void> {
    await this.expire(messageId);
  }

  private step(messageId: string, render: Render, rule: (post: LfgPost) => LfgStep): Promise<LfgOutcome> {
    return this.locked(messageId, async () => {
      const post = this.posts.get(messageId);
      if (!post) return { ok: false, reason: "unknown" } as const;
      // Its timer has not run yet (a restart, a busy shard): closed now.
      if (isExpired(post, this.now())) {
        await this.finish(post, "expired", render);
        return { ok: false, reason: "expired" } as const;
      }
      const result = rule(post);
      if (!result.ok) return result;
      if (result.closed) {
        await this.finish(result.post, result.closed, render);
        return result;
      }
      this.posts.set(messageId, result.post);
      if ((await this.show(render, result.post, null)) === "gone") {
        this.messageDeleted(messageId);
        return { ok: false, reason: "unknown" } as const;
      }
      await this.persist(result.post);
      return result;
    });
  }

  private async finish(post: LfgPost, reason: LfgCloseReason, render: Render): Promise<void> {
    this.drop(post.messageId);
    if ((await this.show(render, post, reason)) === "failed") log.warn("lfg post closed without its message", { guild: post.guildId, reason });
    await this.deps.store?.close(post.guildId, post.messageId).catch((error: unknown) => log.warn("lfg post not forgotten", { error }));
  }

  /**
   * The interaction's own update first; when it fails (expired, already
   * answered), the message is edited instead. Never throws.
   */
  private async show(render: Render, post: LfgPost, closed: LfgCloseReason | null): Promise<EditResult> {
    const first = await render(post, closed).catch(() => "failed" as const);
    if (first !== "failed" || render === this.deps.edit) return first;
    return this.deps.edit(post, closed).catch(() => "failed" as const);
  }

  private async expire(messageId: string): Promise<void> {
    await this.locked(messageId, async () => {
      const post = this.posts.get(messageId);
      if (post) await this.finish(post, "expired", this.deps.edit);
    });
  }

  private schedule(post: LfgPost): void {
    clearTimeout(this.timers.get(post.messageId));
    const delay = Math.max(0, post.expiresAt - this.now());
    const timer = setTimeout(() => void this.expire(post.messageId).catch((error: unknown) => log.warn("lfg expiry failed", { error })), delay);
    timer.unref?.();
    this.timers.set(post.messageId, timer);
  }

  private drop(messageId: string): void {
    this.posts.delete(messageId);
    clearTimeout(this.timers.get(messageId));
    this.timers.delete(messageId);
  }

  private async persist(post: LfgPost): Promise<void> {
    await this.deps.store?.save(post).catch((error: unknown) => log.warn("lfg post not saved", { guild: post.guildId, error }));
  }

  private locked<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(key) ?? Promise.resolve();
    const run = previous.then(task, task);
    const tail = run.catch(() => undefined);
    this.locks.set(key, tail);
    void tail.then(() => {
      if (this.locks.get(key) === tail) this.locks.delete(key);
    });
    return run;
  }
}
