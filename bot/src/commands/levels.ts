import { ChannelType, MessageFlags, PermissionFlagsBits, type SlashCommandBooleanOption, type SlashCommandChannelOption } from "discord.js";
import { boardEmbed, STREAK_PREFIX } from "../community/levels.js";
import { optionName, slash } from "../discord/builders.js";
import { canPostIn } from "../discord/community.js";
import type { Command, ComponentHandler } from "../discord/types.js";
import { baseEmbed, dexNote, FAMILY_COLORS } from "../embeds/common.js";
import { t } from "../i18n/index.js";
import { levelsApi } from "../site/levels.js";

/**
 * Activity levels and streak reminders, in any server that turns them on:
 * - `/levels top`: the server's members by XP (XP is per member, every
 *   server together; the site says who belongs to the server);
 * - `/levels setup [enabled] [channel] [reminders] [no-posts]` (Manage
 *   Server): only the options given change;
 * - `/reminders on:`: a member's own streak reminders, anywhere;
 * - the reminder DM's "stop" button.
 */

const boolOption = (command: string, option: string, required = false) => (o: SlashCommandBooleanOption) =>
  o.setName(optionName(command, option)).setDescription(t(`commands.${command}.options.${option}.description`)).setRequired(required);

const channelOption = (o: SlashCommandChannelOption) =>
  o
    .setName(optionName("levels", "channel"))
    .setDescription(t("commands.levels.options.channel.description"))
    .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);

const subName = (name: "top" | "setup") => t(`commands.levels.sub.${name}.name`);

export const levels: Command = {
  key: "levels",
  guildOnly: true,
  data: () =>
    slash("levels", { guildOnly: true })
      .addSubcommand((s) => s.setName(subName("top")).setDescription(t("commands.levels.sub.top.description")))
      .addSubcommand((s) =>
        s
          .setName(subName("setup"))
          .setDescription(t("commands.levels.sub.setup.description"))
          .addBooleanOption(boolOption("levels", "enabled"))
          .addChannelOption(channelOption)
          .addBooleanOption(boolOption("levels", "reminders"))
          .addBooleanOption(boolOption("levels", "noPosts")),
      )
      .toJSON(),
  async execute(interaction, ctx) {
    const site = ctx.services.site;
    if (!site || !interaction.inCachedGuild()) {
      await interaction.editReply({ embeds: [dexNote(ctx, ctx.t("ui.common.siteDown"))] });
      return;
    }
    const api = levelsApi(site);
    const guild = interaction.guild;

    if (interaction.options.getSubcommand(true) === subName("top")) {
      const settings = await site.settings(guild.id);
      if (!settings.levels.on) {
        await interaction.editReply({ embeds: [dexNote(ctx, ctx.t("community.levels.off"))] });
        return;
      }
      const board = await api.board(guild.id, interaction.user.id, guild.id === ctx.services.config.SUPPORT_GUILD_ID);
      await interaction.editReply({ embeds: [boardEmbed(ctx, board, guild.name)], allowedMentions: { parse: [] } });
      return;
    }

    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.editReply({ content: ctx.t("ui.common.noPermission") });
      return;
    }
    const enabled = interaction.options.getBoolean(optionName("levels", "enabled"));
    const reminders = interaction.options.getBoolean(optionName("levels", "reminders"));
    const channel = interaction.options.getChannel(optionName("levels", "channel"));
    const noPosts = interaction.options.getBoolean(optionName("levels", "noPosts"));
    const patch = {
      ...(enabled !== null ? { on: enabled } : {}),
      ...(reminders !== null ? { streakReminders: reminders } : {}),
      ...(channel ? { channelId: channel.id } : noPosts ? { channelId: null } : {}),
    };
    const saved = Object.keys(patch).length ? await api.update(guild.id, patch) : await api.settings(guild.id);
    site.forgetGuild(guild.id);

    const warnings: string[] = [];
    if (saved.channelId && !canPostIn(guild, saved.channelId)) warnings.push(ctx.t("ui.community.cannotPost", { channel: `<#${saved.channelId}>` }));
    if (saved.on && !guild.members.me?.permissions.has(PermissionFlagsBits.ManageRoles)) warnings.push(ctx.t("community.levels.needsManageRoles"));
    const on = ctx.t("ui.community.on");
    const off = ctx.t("ui.community.off");
    const embed = baseEmbed(ctx, FAMILY_COLORS.setup)
      .setTitle(ctx.t("community.levels.setupTitle"))
      .addFields(
        { name: ctx.t("community.levels.setupLevels"), value: saved.on ? on : off, inline: true },
        { name: ctx.t("community.levels.setupChannel"), value: saved.channelId ? `<#${saved.channelId}>` : ctx.t("community.levels.rolesOnly"), inline: true },
        { name: ctx.t("community.levels.setupReminders"), value: saved.streakReminders ? on : off, inline: true },
      )
      .setDescription([ctx.t("community.levels.how"), ...warnings].join("\n\n"));
    await interaction.editReply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};

export const reminders: Command = {
  key: "reminders",
  ephemeral: true,
  data: () => slash("reminders").addBooleanOption(boolOption("reminders", "on", true)).toJSON(),
  async execute(interaction, ctx) {
    const site = ctx.services.site;
    if (!site) {
      await interaction.editReply({ embeds: [dexNote(ctx, ctx.t("ui.common.siteDown"))] });
      return;
    }
    const on = interaction.options.getBoolean(optionName("reminders", "on"), true);
    await levelsApi(site).setReminders(interaction.user.id, on);
    await interaction.editReply({ content: ctx.t(on ? "community.streaks.turnedOn" : "community.streaks.turnedOff") });
  },
};

/** "Stop reminders", under the DM. */
export const streakHandler: ComponentHandler = {
  prefix: STREAK_PREFIX,
  async handle(interaction, ctx, args) {
    if (args[0] !== "off" || !ctx.services.site) return;
    await interaction.deferUpdate();
    await levelsApi(ctx.services.site).setReminders(interaction.user.id, false);
    await interaction.editReply({ components: [] });
    await interaction.followUp({ content: ctx.t("community.streaks.turnedOff"), flags: MessageFlags.Ephemeral });
  },
};
