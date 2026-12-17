import { z } from "zod";

/**
 * A server's support tickets and patch discussion threads, set by the bot
 * (`/staff`) or the dashboard and used by the bot (its ticket buttons, its
 * patch announcements): the channels and the staff role it uses, and the
 * tickets it keeps across restarts. Pure module, no database.
 */

const snowflake = z.string().regex(/^\d{17,20}$/);

/** The kinds of tickets the panel offers (the bot's `TICKET_CATEGORIES`). */
export const TICKET_CATEGORIES = ["site", "bot", "account", "idea", "other"] as const;
export const TICKET_STATUSES = ["open", "claimed", "closed", "deleted"] as const;
export const TICKET_SUBJECT_MAX = 100;
/** Tickets not deleted per server: the bot allows one per member and category; a ceiling against a runaway. */
export const MAX_ACTIVE_TICKETS = 200;

/** What the bot changes: only the fields it sends; `null` clears a channel or the role. */
export const supportInput = z
  .object({
    ticketCategoryId: snowflake.nullable().optional(),
    ticketStaffRoleId: snowflake.nullable().optional(),
    ticketLogChannelId: snowflake.nullable().optional(),
    ticketDmTranscript: z.boolean().optional(),
    patchThreadChannelId: snowflake.nullable().optional(),
    patchThreadsOff: z.boolean().optional(),
    patchThreadVersion: z.string().min(1).max(40).nullable().optional(),
  })
  .strict();
export type SupportInput = z.infer<typeof supportInput>;

export interface SupportView {
  ticketCategoryId: string | null;
  ticketStaffRoleId: string | null;
  ticketLogChannelId: string | null;
  ticketDmTranscript: boolean;
  patchThreadChannelId: string | null;
  patchThreadsOff: boolean;
  patchThreadVersion: string | null;
}

export const SUPPORT_DEFAULTS: SupportView = {
  ticketCategoryId: null,
  ticketStaffRoleId: null,
  ticketLogChannelId: null,
  ticketDmTranscript: false,
  patchThreadChannelId: null,
  // Opt-in: a server turns them on with `/staff patch` or the dashboard.
  patchThreadsOff: true,
  patchThreadVersion: null,
};

/** The columns read here, as Prisma returns them (null: a server without settings yet). */
export function supportView(row: Partial<SupportView> | null): SupportView {
  return {
    ticketCategoryId: row?.ticketCategoryId ?? null,
    ticketStaffRoleId: row?.ticketStaffRoleId ?? null,
    ticketLogChannelId: row?.ticketLogChannelId ?? null,
    ticketDmTranscript: row?.ticketDmTranscript ?? false,
    patchThreadChannelId: row?.patchThreadChannelId ?? null,
    patchThreadsOff: row?.patchThreadsOff ?? true,
    patchThreadVersion: row?.patchThreadVersion ?? null,
  };
}

/** Only the fields sent, for an update (and the create of a server without settings yet). */
export function supportWrite(input: SupportInput): Partial<SupportView> {
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) as Partial<SupportView>;
}

// ─── Tickets ───────────────────────────────────────────────────────────

const ms = z.number().int().positive();

export const ticketInput = z
  .object({
    channelId: snowflake,
    userId: snowflake,
    category: z.enum(TICKET_CATEGORIES),
    // `TICKET_SUBJECT_MAX` characters, each up to two UTF-16 units.
    subject: z.string().min(1).max(TICKET_SUBJECT_MAX * 2),
    status: z.enum(TICKET_STATUSES),
    claimedBy: snowflake.nullable(),
    closedBy: snowflake.nullable(),
    createdAt: ms,
    closedAt: ms.nullable(),
    deleteAt: ms.nullable(),
  })
  .strict();
export type TicketInput = z.infer<typeof ticketInput>;

export const ticketSaveInput = z.object({ ticket: ticketInput }).strict();

/** A row as stored (only the fields read here). */
export interface TicketRow {
  channelId: string;
  userId: string;
  category: string;
  subject: string;
  status: string;
  claimedBy: string | null;
  closedBy: string | null;
  createdAt: Date;
  closedAt: Date | null;
  deleteAt: Date | null;
}

/** What the bot reads back; a row that no longer reads (edited by hand) is dropped. */
export function ticketView(row: TicketRow): TicketInput | null {
  const parsed = ticketInput.safeParse({
    channelId: row.channelId,
    userId: row.userId,
    category: row.category,
    subject: row.subject,
    status: row.status,
    claimedBy: row.claimedBy,
    closedBy: row.closedBy,
    createdAt: row.createdAt.getTime(),
    closedAt: row.closedAt?.getTime() ?? null,
    deleteAt: row.deleteAt?.getTime() ?? null,
  });
  return parsed.success ? parsed.data : null;
}

/** The row to write for a ticket (its channel id is the key). */
export const ticketRow = (guildId: string, ticket: TicketInput) => ({
  guildId,
  userId: ticket.userId,
  category: ticket.category,
  subject: [...ticket.subject].slice(0, TICKET_SUBJECT_MAX).join(""),
  status: ticket.status,
  claimedBy: ticket.claimedBy,
  closedBy: ticket.closedBy,
  createdAt: new Date(ticket.createdAt),
  closedAt: ticket.closedAt === null ? null : new Date(ticket.closedAt),
  deleteAt: ticket.deleteAt === null ? null : new Date(ticket.deleteAt),
});
