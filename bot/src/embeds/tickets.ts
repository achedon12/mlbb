import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  type APIEmbed,
  type RESTPostAPIChannelMessageJSONBody,
} from "discord.js";
import { TICKET_CATEGORIES, TICKET_DESCRIPTION_MAX, TICKET_SUBJECT_MAX, type Ticket, type TicketCategory } from "../managers/tickets.js";
import { baseEmbed, clip, COLORS, plain, withDex, type View } from "./common.js";

/**
 * The tickets' messages: the panel members open them from, the modal that
 * asks for the subject, the ticket's first message and its buttons, and the
 * notices of a ticket closed or reopened. Every text a member typed is
 * escaped (`plain`); mentions are decided by whoever sends.
 */

export const TICKET_PREFIX = "ticket";
export const TICKET_NEW_ID = `${TICKET_PREFIX}:new`;
export const TICKET_PICK_ID = `${TICKET_PREFIX}:pick`;
export const ticketModalId = (category: TicketCategory) => `${TICKET_PREFIX}:modal:${category}`;
export const TICKET_SUBJECT_FIELD = "subject";
export const TICKET_DESCRIPTION_FIELD = "description";

const EMOJI: Record<TicketCategory, string> = { site: "🌐", bot: "🤖", account: "👤", idea: "💡", other: "❔" };

export const categoryLabel = (view: View, category: TicketCategory) => view.t(`ui.tickets.categories.${category}`);

/** The panel: what tickets are for, a menu of the kinds, and a button for anything else. */
export function ticketPanelMessage(view: View, withCategories: boolean): RESTPostAPIChannelMessageJSONBody {
  const embed = withDex(view, baseEmbed(view, COLORS.blurple).setTitle(view.t("ui.tickets.panelTitle")).setDescription(view.t("ui.tickets.panelBody")), "carte");
  const rows: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[] = [];
  if (withCategories) {
    rows.push(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(TICKET_PICK_ID)
          .setPlaceholder(view.t("ui.tickets.pickPlaceholder"))
          .addOptions(TICKET_CATEGORIES.map((c) => ({ label: categoryLabel(view, c), value: c, emoji: { name: EMOJI[c] } }))),
      ),
    );
  }
  rows.push(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(TICKET_NEW_ID).setStyle(ButtonStyle.Primary).setEmoji({ name: "🎫" }).setLabel(view.t("ui.tickets.open")),
    ),
  );
  return { embeds: [embed.toJSON()], components: rows.map((r) => r.toJSON()), allowed_mentions: { parse: [] } };
}

/** Subject (one line) and description, asked before anything is created. */
export function ticketModal(view: View, category: TicketCategory): ModalBuilder {
  return new ModalBuilder()
    .setCustomId(ticketModalId(category))
    .setTitle(clip(view.t("ui.tickets.modalTitle", { category: categoryLabel(view, category) }), 45))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId(TICKET_SUBJECT_FIELD)
          .setLabel(clip(view.t("ui.tickets.subject"), 45))
          .setStyle(TextInputStyle.Short)
          .setMinLength(3)
          .setMaxLength(TICKET_SUBJECT_MAX)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId(TICKET_DESCRIPTION_FIELD)
          .setLabel(clip(view.t("ui.tickets.description"), 45))
          .setStyle(TextInputStyle.Paragraph)
          .setMinLength(10)
          .setMaxLength(TICKET_DESCRIPTION_MAX)
          .setRequired(true),
      ),
    );
}

/** The buttons under an open ticket: close it (member or staff), claim it (staff). */
export function ticketControls(view: View, ticket: Pick<Ticket, "status">, disabled = false): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TICKET_PREFIX}:close`)
      .setStyle(ButtonStyle.Danger)
      .setEmoji({ name: "🔒" })
      .setLabel(view.t("ui.tickets.close"))
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId(`${TICKET_PREFIX}:claim`)
      .setStyle(ButtonStyle.Secondary)
      .setEmoji({ name: "🙋" })
      .setLabel(view.t("ui.tickets.claim"))
      .setDisabled(disabled || ticket.status === "claimed"),
  );
}

/** After it closed: reopen or delete now (staff). */
export function closedControls(view: View, disabled = false): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TICKET_PREFIX}:reopen`)
      .setStyle(ButtonStyle.Success)
      .setEmoji({ name: "🔓" })
      .setLabel(view.t("ui.tickets.reopen"))
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId(`${TICKET_PREFIX}:delete`)
      .setStyle(ButtonStyle.Danger)
      .setEmoji({ name: "🗑️" })
      .setLabel(view.t("ui.tickets.delete"))
      .setDisabled(disabled),
  );
}

/** "Open", "Claimed by @x", "Closed". */
function statusLine(view: View, ticket: Ticket): string {
  if (ticket.status === "claimed" && ticket.claimedBy) return view.t("ui.tickets.statusClaimed", { staff: `<@${ticket.claimedBy}>` });
  if (ticket.status === "closed") return view.t("ui.tickets.statusClosed");
  return view.t("ui.tickets.statusOpen");
}

/**
 * The ticket's first message: the staff role pinged in the content (the
 * only mention the send allows), the subject and description escaped.
 */
export function ticketOpeningMessage(view: View, ticket: Ticket, description: string, staffRoleId: string): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.blurple)
    .setTitle(clip(`${EMOJI[ticket.category]} ${plain(ticket.subject)}`, 256))
    .setDescription(clip(plain(description), 4096))
    .addFields(
      { name: view.t("ui.tickets.category"), value: categoryLabel(view, ticket.category), inline: true },
      { name: view.t("ui.tickets.openedBy"), value: `<@${ticket.userId}>`, inline: true },
      { name: view.t("ui.tickets.status"), value: statusLine(view, ticket), inline: true },
    );
  return {
    content: `<@&${staffRoleId}> · ${view.t("ui.tickets.welcome", { member: `<@${ticket.userId}>` })}`,
    embeds: [embed.toJSON()],
    components: [ticketControls(view, ticket).toJSON()],
    allowed_mentions: { parse: [], roles: [staffRoleId], users: [] },
  };
}

/** The first message's embed with the status of now (claimed, closed). */
export function withStatus(view: View, embed: APIEmbed, ticket: Ticket): APIEmbed {
  const label = view.t("ui.tickets.status");
  const fields = (embed.fields ?? []).map((f) => (f.name === label ? { ...f, value: statusLine(view, ticket) } : f));
  return { ...embed, fields };
}

/** The notice posted when a ticket closes: who closed it, when the channel goes, and the staff's buttons. */
export function ticketClosedMessage(view: View, ticket: Ticket, logged: boolean): RESTPostAPIChannelMessageJSONBody {
  const when = ticket.deleteAt ? `<t:${Math.floor(ticket.deleteAt / 1000)}:R>` : "";
  const lines = [
    view.t("ui.tickets.closedBy", { member: `<@${ticket.closedBy ?? ticket.userId}>` }),
    logged ? view.t("ui.tickets.transcriptSaved") : view.t("ui.tickets.transcriptNotSaved"),
    view.t("ui.tickets.deletedIn", { when }),
  ];
  return {
    embeds: [baseEmbed(view, COLORS.slate).setDescription(lines.join("\n")).toJSON()],
    components: [closedControls(view).toJSON()],
    allowed_mentions: { parse: [] },
  };
}

/** The log channel's entry for a closed ticket, with the transcript attached by the sender. */
export function ticketLogMessage(view: View, ticket: Ticket, channelName: string): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.slate)
    .setTitle(clip(`#${channelName} · ${plain(ticket.subject)}`, 256))
    .addFields(
      { name: view.t("ui.tickets.category"), value: categoryLabel(view, ticket.category), inline: true },
      { name: view.t("ui.tickets.openedBy"), value: `<@${ticket.userId}>`, inline: true },
      { name: view.t("ui.tickets.closedByField"), value: ticket.closedBy ? `<@${ticket.closedBy}>` : "-", inline: true },
      ...(ticket.claimedBy ? [{ name: view.t("ui.tickets.claimedBy"), value: `<@${ticket.claimedBy}>`, inline: true }] : []),
    );
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}
