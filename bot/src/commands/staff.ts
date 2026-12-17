import {
  ChannelType,
  PermissionFlagsBits,
  Routes,
  type Guild,
  type SlashCommandBooleanOption,
  type SlashCommandChannelOption,
  type SlashCommandRoleOption,
  type SlashCommandSubcommandBuilder,
} from "discord.js";
import { canPostIn } from "../discord/community.js";
import { optionName, slash } from "../discord/builders.js";
import { canLogIn, ticketSetupProblem } from "../discord/support.js";
import type { Command, Context } from "../discord/types.js";
import { baseEmbed, FAMILY_COLORS } from "../embeds/common.js";
import { ticketPanelMessage } from "../embeds/tickets.js";
import { localizations, t } from "../i18n/index.js";
import { log } from "../log.js";
import { errorLabel } from "../managers/poster.js";
import type { SupportPatch, SupportSettings } from "../site/support.js";

/**
 * `/staff`, the official server's support settings, registered in that
 * server only and limited to Manage Server (checked again here: a server
 * can override a command's default permission). Subcommands:
 * - `tickets role category [log] [dm]`: who answers tickets, where their
 *   channels open, where transcripts go, and whether the member gets theirs;
 * - `panel [categories]`: posts the "open a ticket" panel here;
 * - `patch [channel] [off]`: where patch discussion threads open (unset: on
 *   the announcement itself; a text channel, where a thread needs no
 *   starter message), or none at all;
 * - `show`: the current settings, with what the bot lacks.
 */

type Sub = "tickets" | "panel" | "patch" | "show";

const sub = (name: Sub) => (s: SlashCommandSubcommandBuilder) =>
  s
    .setName(t("en", `commands.staff.sub.${name}.name`))
    .setNameLocalizations(localizations(`commands.staff.sub.${name}.name`))
    .setDescription(t("en", `commands.staff.sub.${name}.description`))
    .setDescriptionLocalizations(localizations(`commands.staff.sub.${name}.description`));

const described = <T extends SlashCommandChannelOption | SlashCommandBooleanOption | SlashCommandRoleOption>(o: T, option: string): T =>
  o
    .setName(optionName("staff", option))
    .setNameLocalizations(localizations(`commands.staff.options.${option}.name`))
    .setDescription(t("en", `commands.staff.options.${option}.description`))
    .setDescriptionLocalizations(localizations(`commands.staff.options.${option}.description`)) as T;

const channelOption = (option: string, types: ChannelType[], required = false) => (o: SlashCommandChannelOption) =>
  described(o, option)
    .setRequired(required)
    .addChannelTypes(...(types as never[]));

const boolOption = (option: string) => (o: SlashCommandBooleanOption) => described(o, option);
const roleOption = (option: string) => (o: SlashCommandRoleOption) => described(o, option).setRequired(true);

const TEXT = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
const subName = (name: Sub) => t("en", `commands.staff.sub.${name}.name`);

/** What the bot needs to open a patch thread and its poll in a channel. */
const THREAD_PERMISSIONS =
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.CreatePublicThreads |
  PermissionFlagsBits.SendMessagesInThreads |
  PermissionFlagsBits.SendPolls |
  PermissionFlagsBits.ReadMessageHistory;

function warningsOf(ctx: Context, guild: Guild, settings: SupportSettings): string[] {
  const out: string[] = [];
  const problem = ticketSetupProblem(guild, settings);
  if (problem && problem !== "not_configured") out.push(ctx.t(`ui.staff.problems.${problem}`));
  if (settings.ticketLogChannelId && !canLogIn(guild, settings.ticketLogChannelId)) {
    out.push(ctx.t("ui.staff.cannotLog", { channel: `<#${settings.ticketLogChannelId}>` }));
  }
  const me = guild.members.me;
  const threads = settings.patchThreadChannelId ? guild.channels.cache.get(settings.patchThreadChannelId) : null;
  if (threads && me && !threads.permissionsFor(me)?.has(THREAD_PERMISSIONS)) {
    out.push(ctx.t("ui.staff.cannotThread", { channel: `<#${threads.id}>` }));
  }
  return out;
}

export const staff: Command = {
  key: "staff",
  ephemeral: true,
  guildOnly: true,
  supportOnly: true,
  data: () =>
    slash("staff", { guildOnly: true })
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((s) =>
        sub("tickets")(s)
          .addRoleOption(roleOption("role"))
          .addChannelOption(channelOption("category", [ChannelType.GuildCategory], true))
          .addChannelOption(channelOption("log", TEXT))
          .addBooleanOption(boolOption("dm")),
      )
      .addSubcommand((s) => sub("panel")(s).addBooleanOption(boolOption("categories")))
      .addSubcommand((s) => sub("patch")(s).addChannelOption(channelOption("channel", [ChannelType.GuildText])).addBooleanOption(boolOption("off")))
      .addSubcommand((s) => sub("show")(s))
      .toJSON(),
  async execute(interaction, ctx) {
    const support = ctx.services.support;
    if (!support || !interaction.inCachedGuild()) {
      await interaction.editReply({ content: ctx.t("ui.community.unavailable") });
      return;
    }
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.editReply({ content: ctx.t("ui.common.noPermission") });
      return;
    }
    const guild = interaction.guild;
    const name = interaction.options.getSubcommand(true);

    if (name === subName("panel")) {
      if (!canPostIn(guild, interaction.channelId)) {
        await interaction.editReply({ content: ctx.t("ui.community.cannotPost", { channel: `<#${interaction.channelId}>` }) });
        return;
      }
      const categories = interaction.options.getBoolean(optionName("staff", "categories")) ?? true;
      try {
        await interaction.client.rest.post(Routes.channelMessages(interaction.channelId), { body: ticketPanelMessage(ctx, categories) });
        await interaction.editReply({ content: ctx.t("ui.staff.panelPosted") });
      } catch (error) {
        log.warn("ticket panel not posted", { error: errorLabel(error) });
        await interaction.editReply({ content: ctx.t("ui.community.cannotPost", { channel: `<#${interaction.channelId}>` }) });
      }
      return;
    }

    let settings: SupportSettings;
    if (name === subName("tickets")) {
      const patch: SupportPatch = {
        ticketStaffRoleId: interaction.options.getRole(optionName("staff", "role"), true).id,
        ticketCategoryId: interaction.options.getChannel(optionName("staff", "category"), true).id,
        ticketLogChannelId: interaction.options.getChannel(optionName("staff", "log"))?.id ?? null,
        ticketDmTranscript: interaction.options.getBoolean(optionName("staff", "dm")) ?? false,
      };
      settings = await support.api.update(guild.id, patch);
    } else if (name === subName("patch")) {
      settings = await support.api.update(guild.id, {
        patchThreadChannelId: interaction.options.getChannel(optionName("staff", "channel"))?.id ?? null,
        patchThreadsOff: interaction.options.getBoolean(optionName("staff", "off")) ?? false,
      });
    } else {
      settings = await support.api.settings(guild.id);
    }

    const off = ctx.t("ui.community.off");
    const at = (id: string | null) => (id ? `<#${id}>` : off);
    const embed = baseEmbed(ctx, FAMILY_COLORS.setup)
      .setTitle(ctx.t("ui.staff.title"))
      .addFields(
        { name: ctx.t("ui.staff.staffRole"), value: settings.ticketStaffRoleId ? `<@&${settings.ticketStaffRoleId}>` : off, inline: true },
        { name: ctx.t("ui.staff.category"), value: at(settings.ticketCategoryId), inline: true },
        { name: ctx.t("ui.staff.logChannel"), value: at(settings.ticketLogChannelId), inline: true },
        { name: ctx.t("ui.staff.dm"), value: settings.ticketDmTranscript ? ctx.t("ui.community.on") : off, inline: true },
        { name: ctx.t("ui.staff.openTickets"), value: String(support.tickets.count()), inline: true },
        {
          name: ctx.t("ui.staff.patchThreads"),
          value: settings.patchThreadsOff ? off : settings.patchThreadChannelId ? at(settings.patchThreadChannelId) : ctx.t("ui.staff.onAnnouncement"),
          inline: true,
        },
      );
    const warnings = warningsOf(ctx, guild, settings);
    if (warnings.length) embed.setDescription(warnings.join("\n"));
    await interaction.editReply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
