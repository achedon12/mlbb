import {
  ApplicationFlags,
  AttachmentBuilder,
  ChannelType,
  PermissionFlagsBits,
  RESTJSONErrorCodes,
  Routes,
  type Client,
  type Guild,
  type GuildMember,
  type Message,
  type TextChannel,
} from "discord.js";
import { log } from "../log.js";
import { errorLabel } from "../managers/poster.js";
import { retryStartup } from "../managers/startup-retry.js";
import { CATEGORY_MAX_CHANNELS } from "../managers/temp-voice.js";
import {
  formatTranscript,
  TICKET_BOT_PERMISSIONS,
  TICKET_CLICK_MAX,
  TICKET_CLICK_WINDOW_MS,
  TICKET_OPEN_MAX,
  TICKET_OPEN_WINDOW_MS,
  TICKET_REASON,
  TicketManager,
  ticketChannelName,
  ticketOverwrites,
  TRANSCRIPT_MAX_MESSAGES,
  type Ticket,
  type TicketActor,
  type TranscriptMessage,
} from "../managers/tickets.js";
import { activeCommunityGuilds } from "../site/community.js";
import { SupportApi, type SupportSettings } from "../site/support.js";
import type { SiteClient } from "../site/internal-api.js";
import { MemberRateLimit } from "./role-menus.js";

/**
 * Support tickets, wired to a shard, in every server it holds: on whenever
 * the site is configured; a server sets them up with `/staff tickets` or
 * the dashboard.
 *
 * Permissions the bot needs in a server: Manage Channels and Manage Roles on the
 * tickets' category (to create the private channels and set who sees
 * them), View Channel / Send Messages / Embed Links / Attach Files / Read
 * Message History in it and in the log channel. A missing one costs a log
 * line and that action, never a crash.
 */

export interface Support {
  api: SupportApi;
  tickets: TicketManager;
  /** Members per window: opening tickets, clicking their buttons. */
  openLimit: MemberRateLimit;
  clickLimit: MemberRateLimit;
  /** Does Discord give the bot other members' message text (the Message Content intent)? Read at start. */
  messageContent: boolean;
}

export function createSupport(client: Client, site: SiteClient | null): Support | null {
  if (!site) return null;
  const api = new SupportApi(site);
  const tickets = new TicketManager({
    store: { list: (id) => api.tickets(id), save: (id, ticket) => api.saveTicket(id, ticket) },
    exists: (guildId, channelId) => client.guilds.cache.get(guildId)?.channels.cache.has(channelId) ?? false,
    async deleteChannel(channelId) {
      try {
        await client.rest.delete(Routes.channel(channelId), { reason: TICKET_REASON });
        return "ok";
      } catch (error) {
        const code = (error as { code?: unknown }).code;
        if (code === RESTJSONErrorCodes.UnknownChannel) return "gone";
        log.warn("ticket channel not deleted", { error: errorLabel(error) });
        return "failed";
      }
    },
  });
  return {
    api,
    tickets,
    openLimit: new MemberRateLimit(TICKET_OPEN_MAX, TICKET_OPEN_WINDOW_MS, 5_000),
    clickLimit: new MemberRateLimit(TICKET_CLICK_MAX, TICKET_CLICK_WINDOW_MS, 5_000),
    messageContent: false,
  };
}

/**
 * After the shard is ready: the open tickets of its servers restored, the
 * closed ones deleted when due. Never throws.
 */
export async function startSupport(client: Client, support: Support | null, site: SiteClient | null): Promise<void> {
  if (!support || !site) return;
  try {
    const app = await client.application?.fetch();
    const flags = app?.flags?.bitfield ?? 0;
    support.messageContent = (flags & (ApplicationFlags.GatewayMessageContent | ApplicationFlags.GatewayMessageContentLimited)) !== 0;
    if (!support.messageContent) log.info("tickets: Message Content intent off, transcripts list attachments and the bot's messages only");
  } catch (error) {
    log.warn("tickets: application flags not read", { error: errorLabel(error) });
  }
  // In the background: during a deploy the site restarts too, so the read is tried again until it works.
  void retryStartup("tickets restore", async () => {
    const { tickets } = await activeCommunityGuilds(site);
    for (const guildId of tickets) if (client.guilds.cache.has(guildId)) await support.tickets.restore(guildId);
  });
}

/** Staff: the configured role, or Manage Server. Owner: who opened it. */
export function ticketActor(member: GuildMember, ticket: Pick<Ticket, "userId"> | null, staffRoleId: string | null): TicketActor {
  if ((staffRoleId && member.roles.cache.has(staffRoleId)) || member.permissions.has(PermissionFlagsBits.ManageGuild)) return "staff";
  return ticket && member.id === ticket.userId ? "owner" : "other";
}

export type SetupProblem = "not_configured" | "category_gone" | "category_permissions" | "category_full" | "staff_role_gone";

/** Can tickets be opened, as the server stands? Null when they can. */
export function ticketSetupProblem(guild: Guild, settings: SupportSettings): SetupProblem | null {
  if (!settings.ticketCategoryId || !settings.ticketStaffRoleId) return "not_configured";
  if (!guild.roles.cache.has(settings.ticketStaffRoleId)) return "staff_role_gone";
  const category = guild.channels.cache.get(settings.ticketCategoryId);
  if (category?.type !== ChannelType.GuildCategory) return "category_gone";
  const me = guild.members.me;
  if (!me || !category.permissionsFor(me).has(TICKET_BOT_PERMISSIONS)) return "category_permissions";
  if (category.children.cache.size >= CATEGORY_MAX_CHANNELS) return "category_full";
  return null;
}

/** The ticket's private channel, under the category; throws when Discord refuses. */
export async function createTicketChannel(guild: Guild, settings: SupportSettings, ticket: Pick<Ticket, "userId" | "category">, username: string): Promise<TextChannel> {
  const overwrites = ticketOverwrites(
    { guildId: guild.id, userId: ticket.userId, staffRoleId: settings.ticketStaffRoleId!, botId: guild.client.user.id },
    "open",
  );
  return guild.channels.create({
    name: ticketChannelName(ticket.category, username, ticket.userId),
    type: ChannelType.GuildText,
    parent: settings.ticketCategoryId!,
    topic: `Ticket ${ticket.category} · ${ticket.userId}`,
    permissionOverwrites: overwrites.map((o) => ({ id: o.id, type: o.type, allow: o.allow, deny: o.deny })),
    reason: TICKET_REASON,
  });
}

/** Locks the member out of writing (closed) or lets them write again (reopened). */
export async function setTicketPermissions(channel: TextChannel, ticket: Ticket, staffRoleId: string): Promise<void> {
  const overwrites = ticketOverwrites({ guildId: channel.guild.id, userId: ticket.userId, staffRoleId, botId: channel.client.user.id }, ticket.status);
  await channel.permissionOverwrites.set(
    overwrites.map((o) => ({ id: o.id, type: o.type, allow: o.allow, deny: o.deny })),
    TICKET_REASON,
  );
}

const toTranscript = (m: Message): TranscriptMessage => ({
  authorId: m.author.id,
  authorName: m.member?.displayName ?? m.author.globalName ?? m.author.username,
  bot: m.author.bot,
  at: m.createdTimestamp,
  content: m.content,
  attachments: [...m.attachments.values()].map((a) => ({ name: a.name, url: a.url })),
  embeds: m.embeds.map((e) => ({ title: e.title, description: e.description })),
});

/** The channel's messages, oldest first, at most `TRANSCRIPT_MAX_MESSAGES`. */
export async function readTicketMessages(channel: TextChannel): Promise<{ messages: TranscriptMessage[]; truncated: boolean }> {
  const out: TranscriptMessage[] = [];
  let before: string | undefined;
  while (out.length < TRANSCRIPT_MAX_MESSAGES) {
    const page = await channel.messages.fetch({ limit: 100, cache: false, ...(before ? { before } : {}) });
    if (!page.size) return { messages: out.reverse(), truncated: false };
    for (const m of page.values()) out.push(toTranscript(m));
    before = page.lastKey();
    if (page.size < 100) return { messages: out.reverse(), truncated: false };
  }
  return { messages: out.slice(0, TRANSCRIPT_MAX_MESSAGES).reverse(), truncated: true };
}

/** The transcript's file name and text, for the log channel and the member. */
export async function ticketTranscript(
  support: Support,
  channel: TextChannel,
  ticket: Ticket,
  closer: { id: string; name: string },
  opener: string,
): Promise<{ name: string; text: string }> {
  const { messages, truncated } = await readTicketMessages(channel);
  const text = formatTranscript(
    {
      channelName: channel.name,
      category: ticket.category,
      subject: ticket.subject,
      openedBy: { id: ticket.userId, name: opener },
      closedBy: closer,
      claimedBy: ticket.claimedBy,
      openedAt: ticket.createdAt,
      closedAt: ticket.closedAt ?? Date.now(),
      contentAvailable: support.messageContent,
      truncated,
    },
    messages,
  );
  return { name: `transcript-${channel.name}.txt`, text };
}

export const transcriptFile = (t: { name: string; text: string }) => new AttachmentBuilder(Buffer.from(t.text, "utf8"), { name: t.name });

/** Can the bot post the transcript in this channel? */
export function canLogIn(guild: Guild, channelId: string | null): boolean {
  if (!channelId) return false;
  const channel = guild.channels.cache.get(channelId);
  const me = guild.members.me;
  if (!channel || !me || (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)) return false;
  const needed = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.SendMessages | PermissionFlagsBits.EmbedLinks | PermissionFlagsBits.AttachFiles;
  return channel.permissionsFor(me)?.has(needed) ?? false;
}
