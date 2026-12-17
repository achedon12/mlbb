import { z } from "zod";
import { TtlCache } from "../cache.js";
import type { SiteRequester } from "./community.js";
import { NotFoundError } from "./http.js";
import { anyBody, snowflake, unwrap } from "./schemas.js";

/**
 * A server's support settings and tickets, on the site
 * (`/api/bot/guilds/:id/support`, `/api/bot/guilds/:id/tickets`). The bot
 * writes them (`/staff`, the tickets' buttons, the patch threads) and so
 * does the dashboard, which asks the shard to forget its copy (`forget`).
 * Pulls nothing of discord.js: the site's own tests run it against the
 * real routes.
 */

/** The kinds of tickets the panel offers, as the site stores them. */
export const TICKET_CATEGORIES = ["site", "bot", "account", "idea", "other"] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export const TICKET_STATUSES = ["open", "claimed", "closed", "deleted"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export const TICKET_SUBJECT_MAX = 100;

export const supportSettings = unwrap(
  z.object({
    ticketCategoryId: snowflake.nullable().catch(null),
    ticketStaffRoleId: snowflake.nullable().catch(null),
    ticketLogChannelId: snowflake.nullable().catch(null),
    ticketDmTranscript: z.boolean().catch(false),
    patchThreadChannelId: snowflake.nullable().catch(null),
    patchThreadsOff: z.boolean().catch(true),
    patchThreadVersion: z.string().max(40).nullable().catch(null),
  }),
);
export type SupportSettings = z.infer<typeof supportSettings>;

export const DEFAULT_SUPPORT: SupportSettings = {
  ticketCategoryId: null,
  ticketStaffRoleId: null,
  ticketLogChannelId: null,
  ticketDmTranscript: false,
  patchThreadChannelId: null,
  // Opt-in, with `/staff patch` or the dashboard.
  patchThreadsOff: true,
  patchThreadVersion: null,
};

export type SupportPatch = Partial<SupportSettings>;

/** A ticket as the bot holds it; its channel is its id. */
export interface Ticket {
  channelId: string;
  userId: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  claimedBy: string | null;
  closedBy: string | null;
  createdAt: number;
  closedAt: number | null;
  deleteAt: number | null;
}

const ms = z.number().int().positive();

const storedTicket = z.object({
  channelId: snowflake,
  userId: snowflake,
  category: z.enum(TICKET_CATEGORIES),
  subject: z.string().min(1).max(TICKET_SUBJECT_MAX * 2),
  status: z.enum(TICKET_STATUSES),
  claimedBy: snowflake.nullable().catch(null),
  closedBy: snowflake.nullable().catch(null),
  createdAt: ms,
  closedAt: ms.nullable().catch(null),
  deleteAt: ms.nullable().catch(null),
});

/** Every ticket of a server not deleted; an unreadable one dropped. */
export const ticketList = unwrap(
  z.object({
    tickets: z
      .array(z.unknown())
      .max(1_000)
      .transform((list) =>
        list.flatMap((t) => {
          const parsed = storedTicket.safeParse(t);
          return parsed.success ? [parsed.data] : [];
        }),
      ),
  }),
);

const SETTINGS_TTL_MS = 2 * 60 * 1000;

export class SupportApi {
  private readonly cache = new TtlCache<SupportSettings>(SETTINGS_TTL_MS, 5_000);

  constructor(private readonly site: SiteRequester) {}

  private load(guildId: string): Promise<SupportSettings> {
    return this.site.request("GET", `/api/bot/guilds/${guildId}/support`, supportSettings).catch((error: unknown) => {
      if (error instanceof NotFoundError) return DEFAULT_SUPPORT;
      throw error;
    });
  }

  /** `fresh`: read past the cache (the manager process, which never sees the shard's writes). */
  async settings(guildId: string, { fresh = false } = {}): Promise<SupportSettings> {
    if (!fresh) return this.cache.getOrLoad(guildId, () => this.load(guildId));
    const loaded = await this.load(guildId);
    this.cache.set(guildId, loaded);
    return loaded;
  }

  /** The dashboard saved this server: read again next time. */
  forget(guildId: string): void {
    this.cache.delete(guildId);
  }

  async update(guildId: string, patch: SupportPatch): Promise<SupportSettings> {
    const saved = await this.site.request("POST", `/api/bot/guilds/${guildId}/support`, supportSettings, patch);
    this.cache.set(guildId, saved);
    return saved;
  }

  async tickets(guildId: string): Promise<Ticket[]> {
    try {
      return (await this.site.request("GET", `/api/bot/guilds/${guildId}/tickets`, ticketList)).tickets;
    } catch (error) {
      if (error instanceof NotFoundError) return [];
      throw error;
    }
  }

  saveTicket(guildId: string, ticket: Ticket): Promise<unknown> {
    return this.site.request("POST", `/api/bot/guilds/${guildId}/tickets`, anyBody, { ticket });
  }
}
