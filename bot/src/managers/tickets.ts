import { OverwriteType, PermissionFlagsBits } from "discord.js";
import { log } from "../log.js";
import { TICKET_CATEGORIES, TICKET_SUBJECT_MAX, type Ticket, type TicketCategory, type TicketStatus } from "../site/support.js";

/**
 * Support tickets of a server: the rules, kept apart from
 * Discord. A ticket is a private channel under the configured category,
 * seen by the member who opened it, the staff role and the bot only.
 *
 *   open ──claim──▶ claimed
 *     │               │
 *     └────close──────┴──▶ closed ──reopen──▶ open / claimed
 *                            │
 *                            └──delete (or the delay)──▶ deleted
 *
 * The member may close their own ticket; claiming, reopening and deleting
 * are the staff's. One ticket per member and category until it is deleted.
 * Every change is saved on the site (`SupportTicket`), so a restart goes on
 * with the open tickets and deletes the closed ones once due.
 */

export { TICKET_CATEGORIES, TICKET_SUBJECT_MAX };
export type { Ticket, TicketCategory, TicketStatus };

/** A closed ticket's channel is deleted this long after, unless the staff reopens it. */
export const TICKET_DELETE_DELAY_MS = 10 * 60 * 1000;
/** Tickets a member may open in the window (a second one in the same category is refused anyway). */
export const TICKET_OPEN_MAX = 3;
export const TICKET_OPEN_WINDOW_MS = 10 * 60 * 1000;
/** Button clicks per member in the window. */
export const TICKET_CLICK_MAX = 8;
export const TICKET_CLICK_WINDOW_MS = 30_000;
export const TICKET_DESCRIPTION_MAX = 1000;
/** Messages read back for a transcript, newest last. */
export const TRANSCRIPT_MAX_MESSAGES = 1000;
/** Reason in the server's audit log. */
export const TICKET_REASON = "MLBBDex support ticket";

export const isTicketCategory = (value: string): value is TicketCategory => (TICKET_CATEGORIES as readonly string[]).includes(value);

// ─── State machine ─────────────────────────────────────────────────────

export type TicketAction = "claim" | "close" | "reopen" | "delete";
export const TICKET_ACTIONS: readonly TicketAction[] = ["claim", "close", "reopen", "delete"];
/** Who clicks: the member who opened it, the staff (the staff role or Manage Server), or anyone else. */
export type TicketActor = "owner" | "staff" | "other";

export type TicketRefusal = "unknown" | "not_allowed" | "already_claimed" | "closed" | "not_closed" | "busy";

export type Transition = { ok: true; status: TicketStatus } | { ok: false; reason: TicketRefusal };

export function ticketTransition(status: TicketStatus, action: TicketAction, actor: TicketActor): Transition {
  if (status === "deleted") return { ok: false, reason: "unknown" };
  const staff = actor === "staff";
  switch (action) {
    case "claim":
      if (!staff) return { ok: false, reason: "not_allowed" };
      if (status === "closed") return { ok: false, reason: "closed" };
      if (status === "claimed") return { ok: false, reason: "already_claimed" };
      return { ok: true, status: "claimed" };
    case "close":
      if (!staff && actor !== "owner") return { ok: false, reason: "not_allowed" };
      if (status === "closed") return { ok: false, reason: "closed" };
      return { ok: true, status: "closed" };
    case "reopen":
      if (!staff) return { ok: false, reason: "not_allowed" };
      if (status !== "closed") return { ok: false, reason: "not_closed" };
      return { ok: true, status: "open" };
    case "delete":
      if (!staff) return { ok: false, reason: "not_allowed" };
      if (status !== "closed") return { ok: false, reason: "not_closed" };
      return { ok: true, status: "deleted" };
  }
}

/** The ticket after an accepted action, by `by` at `now`. */
export function applyTransition(ticket: Ticket, action: TicketAction, status: TicketStatus, by: string, now: number): Ticket {
  switch (action) {
    case "claim":
      return { ...ticket, status, claimedBy: by };
    case "close":
      return { ...ticket, status, closedBy: by, closedAt: now, deleteAt: now + TICKET_DELETE_DELAY_MS };
    case "reopen":
      // Back to whoever had claimed it, if someone had.
      return { ...ticket, status: ticket.claimedBy ? "claimed" : "open", closedBy: null, closedAt: null, deleteAt: null };
    case "delete":
      return { ...ticket, status, deleteAt: null };
  }
}

// ─── Permissions ───────────────────────────────────────────────────────

const VIEW = PermissionFlagsBits.ViewChannel;
const READ = PermissionFlagsBits.ReadMessageHistory;
const WRITE = PermissionFlagsBits.SendMessages | PermissionFlagsBits.AttachFiles | PermissionFlagsBits.EmbedLinks;

export interface TicketOverwrite {
  id: string;
  type: OverwriteType;
  allow: bigint;
  deny: bigint;
}

export interface OverwriteSubjects {
  guildId: string;
  userId: string;
  staffRoleId: string;
  botId: string;
}

/**
 * The channel's permission overwrites. Nobody else sees it (@everyone loses
 * View Channel, whatever the category gives); the member and the staff read
 * and write; once closed, the member still reads it, until it is deleted,
 * but no longer writes. The bot keeps what it needs to post, read the
 * transcript and manage the channel. Only permissions the bot is checked
 * to hold on the category (`TICKET_BOT_PERMISSIONS`) are set: Discord
 * refuses an overwrite granting or denying one it lacks.
 */
export function ticketOverwrites(subjects: OverwriteSubjects, status: TicketStatus): TicketOverwrite[] {
  const closed = status === "closed" || status === "deleted";
  return [
    { id: subjects.guildId, type: OverwriteType.Role, allow: 0n, deny: VIEW },
    { id: subjects.userId, type: OverwriteType.Member, allow: closed ? VIEW | READ : VIEW | READ | WRITE, deny: closed ? WRITE : 0n },
    { id: subjects.staffRoleId, type: OverwriteType.Role, allow: VIEW | READ | WRITE, deny: 0n },
    {
      id: subjects.botId,
      type: OverwriteType.Member,
      allow: VIEW | READ | WRITE | PermissionFlagsBits.ManageChannels,
      deny: 0n,
    },
  ];
}

/** What the bot needs on the category to open tickets there. */
export const TICKET_BOT_PERMISSIONS = VIEW | READ | WRITE | PermissionFlagsBits.ManageChannels | PermissionFlagsBits.ManageRoles;

// ─── Text ──────────────────────────────────────────────────────────────

/** Control, zero-width and bidirectional-override characters: never shown, never stored. */
const invisible = (cp: number) =>
  (cp < 0x20 && cp !== 0x0a) || (cp >= 0x7f && cp <= 0x9f) || (cp >= 0x200b && cp <= 0x200f) || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2060 && cp <= 0x2064) || cp === 0xfeff;

/**
 * Text a member typed, made safe to store and show: control characters
 * and zero-width ones out, runs of spaces and of blank lines folded, cut to
 * `max` characters (whole code points). `oneLine` folds newlines too. The
 * embeds still escape markdown (`plain`) and every send turns mentions off.
 */
export function cleanTicketText(text: string, max: number, oneLine = false): string {
  let out = [...text.replace(/\r\n?/g, "\n").replace(/\t/g, " ")].filter((c) => !invisible(c.codePointAt(0)!)).join("").replace(/ {2,}/g, " ");
  out = oneLine ? out.replace(/\s+/g, " ") : out.replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n");
  return [...out.trim()].slice(0, max).join("").trim();
}

/** `ticket-bot-username`: Discord's channel name rules (lower case, no spaces), 100 at most. */
export function ticketChannelName(category: TicketCategory, username: string, userId: string): string {
  const slug = username
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return `ticket-${category}-${slug || userId.slice(-4)}`;
}

// ─── Transcript ────────────────────────────────────────────────────────

export interface TranscriptMessage {
  authorId: string;
  authorName: string;
  bot: boolean;
  at: number;
  content: string;
  attachments: { name: string; url: string }[];
  embeds: { title: string | null; description: string | null }[];
}

export interface TranscriptMeta {
  channelName: string;
  category: TicketCategory;
  subject: string;
  openedBy: { id: string; name: string };
  closedBy: { id: string; name: string } | null;
  claimedBy: string | null;
  openedAt: number;
  closedAt: number;
  /** False when Discord withholds other members' messages (the Message Content intent is off). */
  contentAvailable: boolean;
  /** More messages than the transcript holds: the oldest were left out. */
  truncated: boolean;
}

const stamp = (ms: number) => new Date(ms).toISOString().replace("T", " ").slice(0, 19) + " UTC";
/** One line of a member's text in the file: no control characters, newlines indented under the message. */
const line = (text: string) => cleanTicketText(text, 4000).replace(/\n/g, "\n    ");

/**
 * The plain-text transcript of a ticket, oldest message first: a header
 * (who, what, when), then one entry per message with its attachments as
 * links and its embeds' titles. Nothing is interpreted (no markdown, no
 * mentions resolved): it is a file, read as text.
 */
export function formatTranscript(meta: TranscriptMeta, messages: TranscriptMessage[]): string {
  const head = [
    `Ticket: #${meta.channelName}`,
    `Category: ${meta.category}`,
    `Subject: ${line(meta.subject)}`,
    `Opened by: ${line(meta.openedBy.name)} (${meta.openedBy.id}) at ${stamp(meta.openedAt)}`,
    ...(meta.claimedBy ? [`Claimed by: ${meta.claimedBy}`] : []),
    `Closed by: ${meta.closedBy ? `${line(meta.closedBy.name)} (${meta.closedBy.id})` : "-"} at ${stamp(meta.closedAt)}`,
    `Messages: ${messages.length}${meta.truncated ? ` (the oldest left out past ${TRANSCRIPT_MAX_MESSAGES})` : ""}`,
    ...(meta.contentAvailable ? [] : ["Note: Discord withheld the members' messages (text and attachments) because the bot's Message Content intent is off; only the bot's own messages are complete."]),
    "=".repeat(60),
  ];
  const body = [...messages]
    .sort((a, b) => a.at - b.at)
    .map((m) => {
      const who = `${line(m.authorName)}${m.bot ? " [bot]" : ""} (${m.authorId})`;
      const parts = [`[${stamp(m.at)}] ${who}`];
      if (m.content.trim()) parts.push(`    ${line(m.content)}`);
      for (const e of m.embeds) {
        const text = [e.title, e.description].filter(Boolean).map((x) => line(x!)).join(" - ");
        if (text) parts.push(`    [embed] ${text}`);
      }
      for (const a of m.attachments) parts.push(`    [attachment] ${line(a.name)}: ${a.url}`);
      return parts.join("\n");
    });
  return [...head, ...body, ""].join("\n");
}

// ─── Manager ───────────────────────────────────────────────────────────

export interface TicketStore {
  list(guildId: string): Promise<Ticket[]>;
  save(guildId: string, ticket: Ticket): Promise<unknown>;
}

export type DeleteResult = "ok" | "gone" | "failed";

export interface TicketManagerDeps {
  store: TicketStore;
  /** Deletes a ticket's channel. */
  deleteChannel(channelId: string): Promise<DeleteResult>;
  /** Does the channel still exist in that server? (after a restart) */
  exists(guildId: string, channelId: string): boolean;
  now?: () => number;
}

export type TicketOutcome = { ok: true; ticket: Ticket; before: Ticket } | { ok: false; reason: TicketRefusal };

/**
 * The tickets of the servers this shard holds, in memory and on the site.
 * One change at a time per ticket (a second click is refused as `busy`),
 * one opening at a time per member, server and category.
 */
export class TicketManager {
  private readonly tickets = new Map<string, Ticket>();
  /** Each ticket's server, by its channel. */
  private readonly guildOf = new Map<string, string>();
  private readonly busy = new Set<string>();
  private readonly opening = new Set<string>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly now: () => number;

  constructor(private readonly deps: TicketManagerDeps) {
    this.now = deps.now ?? Date.now;
  }

  /** A server's tickets not deleted yet. */
  count(guildId: string): number {
    let n = 0;
    for (const channelId of this.tickets.keys()) if (this.guildOf.get(channelId) === guildId) n += 1;
    return n;
  }

  get(channelId: string): Ticket | undefined {
    return this.tickets.get(channelId);
  }

  /** The member's ticket in that server and category that is not deleted yet. */
  openOf(guildId: string, userId: string, category: TicketCategory): Ticket | undefined {
    for (const t of this.tickets.values()) {
      if (this.guildOf.get(t.channelId) === guildId && t.userId === userId && t.category === category && t.status !== "deleted") return t;
    }
    return undefined;
  }

  /**
   * Holds the member's slot in a category while their channel is created:
   * null when a ticket is already there or being opened. Call the release
   * once done, whatever happened.
   */
  reserve(guildId: string, userId: string, category: TicketCategory): (() => void) | null {
    const key = `${guildId}:${userId}:${category}`;
    if (this.opening.has(key) || this.openOf(guildId, userId, category)) return null;
    this.opening.add(key);
    return () => this.opening.delete(key);
  }

  /** A new ticket, its channel created: saved first; a refusal of the site throws. */
  async add(guildId: string, ticket: Ticket): Promise<void> {
    await this.deps.store.save(guildId, ticket);
    this.guildOf.set(ticket.channelId, guildId);
    this.tickets.set(ticket.channelId, ticket);
  }

  /**
   * An action on a ticket, by `by` as `actor`. `effects` runs with the
   * ticket as it will be, before it is saved (the channel locked, the
   * transcript posted...); when it throws, nothing changes.
   */
  async act(channelId: string, action: TicketAction, actor: TicketActor, by: string, effects: (next: Ticket, before: Ticket) => Promise<void>): Promise<TicketOutcome> {
    const before = this.tickets.get(channelId);
    if (!before) return { ok: false, reason: "unknown" };
    if (this.busy.has(channelId)) return { ok: false, reason: "busy" };
    const verdict = ticketTransition(before.status, action, actor);
    if (!verdict.ok) return verdict;
    this.busy.add(channelId);
    try {
      const next = applyTransition(before, action, verdict.status, by, this.now());
      await effects(next, before);
      await this.commit(next);
      return { ok: true, ticket: next, before };
    } finally {
      this.busy.delete(channelId);
    }
  }

  /** Saves a ticket as it now stands and (un)schedules its deletion. */
  private async commit(ticket: Ticket): Promise<void> {
    const guildId = this.guildOf.get(ticket.channelId);
    if (ticket.status === "deleted") {
      this.tickets.delete(ticket.channelId);
      this.guildOf.delete(ticket.channelId);
    } else this.tickets.set(ticket.channelId, ticket);
    this.schedule(ticket);
    if (!guildId) return;
    await this.deps.store.save(guildId, ticket).catch((error: unknown) => log.warn("ticket not saved", { error }));
  }

  private schedule(ticket: Ticket): void {
    const timer = this.timers.get(ticket.channelId);
    if (timer) clearTimeout(timer);
    this.timers.delete(ticket.channelId);
    if (ticket.status !== "closed" || ticket.deleteAt === null) return;
    const wait = Math.max(0, ticket.deleteAt - this.now());
    const next = setTimeout(() => void this.expire(ticket.channelId), wait);
    next.unref?.();
    this.timers.set(ticket.channelId, next);
  }

  /** A closed ticket whose delay ran out: its channel deleted, the ticket marked so. */
  async expire(channelId: string): Promise<void> {
    this.timers.delete(channelId);
    const ticket = this.tickets.get(channelId);
    if (!ticket || ticket.status !== "closed" || this.busy.has(channelId)) return;
    if (ticket.deleteAt !== null && ticket.deleteAt > this.now()) return this.schedule(ticket);
    this.busy.add(channelId);
    try {
      const result = await this.deps.deleteChannel(channelId);
      if (result === "failed") {
        // Tried again in a minute: a permission back, Discord up again.
        this.schedule({ ...ticket, deleteAt: this.now() + 60_000 });
        return;
      }
      await this.commit({ ...ticket, status: "deleted", deleteAt: null });
    } finally {
      this.busy.delete(channelId);
    }
  }

  /** A ticket's channel was deleted by hand: the ticket goes with it. */
  async channelGone(channelId: string): Promise<void> {
    const ticket = this.tickets.get(channelId);
    if (!ticket) return;
    await this.commit({ ...ticket, status: "deleted", deleteAt: null });
  }

  /**
   * After a restart: the tickets read back, those whose channel is gone
   * marked deleted, the closed ones deleted when due (or scheduled).
   * Throws when the site cannot be read, for the caller to try again
   * (`retryStartup`); a second run picks up where the first stopped.
   */
  async restore(guildId: string): Promise<void> {
    const list = await this.deps.store.list(guildId);
    for (const ticket of list) {
      if (ticket.status === "deleted" || this.tickets.has(ticket.channelId)) continue;
      this.guildOf.set(ticket.channelId, guildId);
      if (!this.deps.exists(guildId, ticket.channelId)) {
        this.tickets.set(ticket.channelId, ticket);
        await this.channelGone(ticket.channelId);
        continue;
      }
      this.tickets.set(ticket.channelId, ticket);
      this.schedule(ticket);
    }
    log.info("tickets restored", { guild: guildId, count: this.count(guildId) });
  }

  stop(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }
}
