import {
  ChannelType,
  MessageFlags,
  Routes,
  type ButtonInteraction,
  type ModalSubmitInteraction,
  type RepliableInteraction,
  type StringSelectMenuInteraction,
  type TextChannel,
} from "discord.js";
import {
  canLogIn,
  createTicketChannel,
  setTicketPermissions,
  ticketActor,
  ticketSetupProblem,
  ticketTranscript,
  transcriptFile,
  type Support,
} from "../discord/support.js";
import type { ComponentHandler, Context } from "../discord/types.js";
import { plain } from "../embeds/common.js";
import {
  closedControls,
  TICKET_DESCRIPTION_FIELD,
  TICKET_PREFIX,
  TICKET_SUBJECT_FIELD,
  ticketClosedMessage,
  ticketControls,
  ticketLogMessage,
  ticketModal,
  ticketOpeningMessage,
  withStatus,
} from "../embeds/tickets.js";
import { log } from "../log.js";
import { errorLabel } from "../managers/poster.js";
import {
  cleanTicketText,
  isTicketCategory,
  TICKET_ACTIONS,
  TICKET_DESCRIPTION_MAX,
  TICKET_SUBJECT_MAX,
  ticketTransition,
  type Ticket,
  type TicketAction,
  type TicketCategory,
  type TicketRefusal,
} from "../managers/tickets.js";

/**
 * Support tickets of the official server: the panel's button and menu
 * (`ticket:new`, `ticket:pick`) ask for a subject in a modal
 * (`ticket:modal:<category>`), which opens the private channel; inside,
 * `ticket:close` / `ticket:claim`, then `ticket:reopen` / `ticket:delete`.
 * The rules and the persistence are `TicketManager`'s (`managers/tickets.ts`);
 * this reads Discord's side and answers, privately. Anything from another
 * server, or a channel that is no ticket, is refused.
 */

const REFUSALS: Record<TicketRefusal, string> = {
  unknown: "ui.tickets.refused.unknown",
  not_allowed: "ui.tickets.refused.notAllowed",
  already_claimed: "ui.tickets.refused.alreadyClaimed",
  closed: "ui.tickets.refused.closed",
  not_closed: "ui.tickets.refused.notClosed",
  busy: "ui.tickets.refused.busy",
};

function supportOf(interaction: RepliableInteraction, ctx: Context): Support | null {
  const support = ctx.services.support;
  if (!support || !interaction.inCachedGuild()) return null;
  return support;
}

const whisper = (interaction: RepliableInteraction, content: string) =>
  interaction.deferred || interaction.replied
    ? interaction.followUp({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } })
    : interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/** The panel: a category picked (or "other" from the button), the modal shown, nothing created yet. */
async function askSubject(interaction: ButtonInteraction<"cached"> | StringSelectMenuInteraction<"cached">, ctx: Context, support: Support, category: TicketCategory) {
  const existing = support.tickets.openOf(interaction.guildId, interaction.user.id, category);
  if (existing) {
    await whisper(interaction, ctx.t("ui.tickets.alreadyOpen", { channel: `<#${existing.channelId}>` }));
    return;
  }
  await interaction.showModal(ticketModal(ctx, category));
}

async function openTicket(interaction: ModalSubmitInteraction<"cached">, ctx: Context, support: Support, category: TicketCategory): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const say = (content: string) => interaction.editReply({ content, allowedMentions: { parse: [] } });
  const guild = interaction.guild;
  const userId = interaction.user.id;
  if (!support.openLimit.allow(`${guild.id}:${userId}`, Date.now())) {
    await say(ctx.t("ui.tickets.slowDown"));
    return;
  }
  const release = support.tickets.reserve(guild.id, userId, category);
  if (!release) {
    const existing = support.tickets.openOf(guild.id, userId, category);
    await say(existing ? ctx.t("ui.tickets.alreadyOpen", { channel: `<#${existing.channelId}>` }) : ctx.t("ui.tickets.refused.busy"));
    return;
  }
  try {
    const subject = cleanTicketText(interaction.fields.getTextInputValue(TICKET_SUBJECT_FIELD), TICKET_SUBJECT_MAX, true);
    const description = cleanTicketText(interaction.fields.getTextInputValue(TICKET_DESCRIPTION_FIELD), TICKET_DESCRIPTION_MAX);
    if (!subject || !description) {
      await say(ctx.t("ui.tickets.empty"));
      return;
    }
    const settings = await support.api.settings(guild.id);
    const problem = ticketSetupProblem(guild, settings);
    if (problem) {
      log.warn("tickets: cannot open one", { guild: guild.id, problem });
      await say(ctx.t("ui.tickets.unavailable"));
      return;
    }
    let channel: TextChannel;
    try {
      channel = await createTicketChannel(guild, settings, { userId, category }, interaction.user.username);
    } catch (error) {
      log.warn("ticket channel not created", { error: errorLabel(error) });
      await say(ctx.t("ui.tickets.failed"));
      return;
    }
    const ticket: Ticket = {
      channelId: channel.id,
      userId,
      category,
      subject,
      status: "open",
      claimedBy: null,
      closedBy: null,
      createdAt: Date.now(),
      closedAt: null,
      deleteAt: null,
    };
    try {
      await support.tickets.add(guild.id, ticket);
    } catch (error) {
      // Not saved (the site refused or is down): no channel left behind.
      log.warn("ticket not saved", { error: errorLabel(error) });
      await channel.delete("MLBBDex support ticket not saved").catch(() => undefined);
      await say(ctx.t("ui.tickets.failed"));
      return;
    }
    await interaction.client.rest
      .post(Routes.channelMessages(channel.id), { body: ticketOpeningMessage(ctx, ticket, description, settings.ticketStaffRoleId!) })
      .catch((error: unknown) => log.warn("ticket first message not posted", { error: errorLabel(error) }));
    await say(ctx.t("ui.tickets.created", { channel: `<#${channel.id}>` }));
  } finally {
    release();
  }
}

/** The member's name for the transcript, whether still in the server or not. */
async function nameOf(interaction: ButtonInteraction<"cached">, userId: string): Promise<string> {
  if (userId === interaction.user.id) return interaction.member.displayName;
  const user = await interaction.client.users.fetch(userId, { cache: false }).catch(() => null);
  return user ? (user.globalName ?? user.username) : userId;
}

async function act(interaction: ButtonInteraction<"cached">, ctx: Context, support: Support, action: TicketAction): Promise<void> {
  const guild = interaction.guild;
  if (!support.clickLimit.allow(`${guild.id}:${interaction.user.id}`, Date.now())) {
    await whisper(interaction, ctx.t("ui.tickets.slowDown"));
    return;
  }
  const current = support.tickets.get(interaction.channelId);
  const channel = interaction.channel;
  if (!current || channel?.type !== ChannelType.GuildText) {
    await whisper(interaction, ctx.t(REFUSALS.unknown));
    return;
  }
  const settings = await support.api.settings(guild.id);
  const staffRoleId = settings.ticketStaffRoleId;
  const actor = ticketActor(interaction.member, current, staffRoleId);
  // Refused at once, before anything is acknowledged: the answer stays private.
  const verdict = ticketTransition(current.status, action, actor);
  if (!verdict.ok) {
    await whisper(interaction, ctx.t(REFUSALS[verdict.reason]));
    return;
  }
  if ((action === "close" || action === "reopen") && !staffRoleId) {
    await whisper(interaction, ctx.t("ui.tickets.unavailable"));
    return;
  }
  await interaction.deferUpdate();
  const by = interaction.user.id;
  let logged = false;

  const outcome = await support.tickets.act(interaction.channelId, action, actor, by, async (next) => {
    if (action === "close") {
      await setTicketPermissions(channel, next, staffRoleId!);
      try {
        const transcript = await ticketTranscript(support, channel, next, { id: by, name: interaction.member.displayName }, await nameOf(interaction, next.userId));
        if (canLogIn(guild, settings.ticketLogChannelId)) {
          const logChannel = guild.channels.cache.get(settings.ticketLogChannelId!) as TextChannel;
          const body = ticketLogMessage(ctx, next, channel.name);
          await logChannel.send({ embeds: body.embeds, files: [transcriptFile(transcript)], allowedMentions: { parse: [] } });
          logged = true;
        } else if (settings.ticketLogChannelId) {
          log.warn("tickets: the bot cannot post in the log channel", { guild: guild.id });
        }
        if (settings.ticketDmTranscript) {
          await interaction.client.users
            .send(next.userId, {
              content: ctx.t("ui.tickets.dmTranscript", { subject: plain(next.subject), server: plain(guild.name) }),
              files: [transcriptFile(transcript)],
              allowedMentions: { parse: [] },
            })
            .catch((error: unknown) => log.info("ticket transcript DM refused", { error: errorLabel(error) }));
        }
      } catch (error) {
        // No transcript (history unreadable): the ticket still closes.
        log.warn("ticket transcript failed", { error: errorLabel(error) });
      }
    } else if (action === "reopen") {
      await setTicketPermissions(channel, next, staffRoleId!);
    } else if (action === "delete") {
      await channel.delete("MLBBDex support ticket deleted");
    }
  }).catch((error: unknown) => {
    log.warn("ticket action failed", { action, error: errorLabel(error) });
    return null;
  });

  if (!outcome) {
    await whisper(interaction, ctx.t("ui.tickets.failed")).catch(() => undefined);
    return;
  }
  if (!outcome.ok) {
    await whisper(interaction, ctx.t(REFUSALS[outcome.reason])).catch(() => undefined);
    return;
  }
  const ticket = outcome.ticket;
  const post = (body: Parameters<TextChannel["send"]>[0]) => channel.send(body).catch((error: unknown) => log.warn("ticket notice not posted", { error: errorLabel(error) }));
  const embed = interaction.message.embeds[0]?.toJSON();
  try {
    if (action === "claim") {
      await interaction.editReply({ ...(embed ? { embeds: [withStatus(ctx, embed, ticket)] } : {}), components: [ticketControls(ctx, ticket)] });
      await post({ content: ctx.t("ui.tickets.claimedNotice", { staff: `<@${by}>` }), allowedMentions: { parse: [] } });
    } else if (action === "close") {
      await interaction.editReply({ ...(embed ? { embeds: [withStatus(ctx, embed, ticket)] } : {}), components: [ticketControls(ctx, ticket, true)] });
      const body = ticketClosedMessage(ctx, ticket, logged);
      await post({ embeds: body.embeds, components: [closedControls(ctx)], allowedMentions: { parse: [] } });
    } else if (action === "reopen") {
      await interaction.editReply({ components: [closedControls(ctx, true)] });
      await post({ content: ctx.t("ui.tickets.reopenedNotice", { staff: `<@${by}>` }), components: [ticketControls(ctx, ticket)], allowedMentions: { parse: [] } });
    }
  } catch (error) {
    log.warn("ticket message not updated", { action, error: errorLabel(error) });
  }
}

export const ticketHandler: ComponentHandler = {
  prefix: TICKET_PREFIX,
  async handle(interaction, ctx, args) {
    const support = supportOf(interaction, ctx);
    const [action, ...rest] = args;
    if (!support || !interaction.inCachedGuild() || rest.length) {
      await whisper(interaction, ctx.t(REFUSALS.unknown));
      return;
    }
    if (action === "new" && interaction.isButton()) return askSubject(interaction, ctx, support, "other");
    if (action === "pick" && interaction.isStringSelectMenu()) {
      const [value] = interaction.values;
      if (value && isTicketCategory(value)) return askSubject(interaction, ctx, support, value);
    } else if (interaction.isButton() && TICKET_ACTIONS.includes(action as TicketAction)) {
      try {
        return await act(interaction, ctx, support, action as TicketAction);
      } catch (error) {
        // The interaction expired, or Discord did not take the answer: logged, never rethrown.
        log.warn("ticket button failed", { error: errorLabel(error) });
        return;
      }
    }
    await whisper(interaction, ctx.t(REFUSALS.unknown));
  },
  async modal(interaction, ctx, args) {
    const support = supportOf(interaction, ctx);
    const [kind, category, ...rest] = args;
    if (!support || !interaction.inCachedGuild() || kind !== "modal" || !category || !isTicketCategory(category) || rest.length) {
      await whisper(interaction, ctx.t(REFUSALS.unknown));
      return;
    }
    try {
      await openTicket(interaction, ctx, support, category);
    } catch (error) {
      log.warn("ticket not opened", { error: errorLabel(error) });
      await interaction.editReply({ content: ctx.t("ui.tickets.failed") }).catch(() => undefined);
    }
  },
};
