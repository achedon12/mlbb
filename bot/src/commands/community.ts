import {
  ChannelType,
  PermissionFlagsBits,
  Routes,
  type SlashCommandBooleanOption,
  type SlashCommandChannelOption,
  type SlashCommandSubcommandBuilder,
} from "discord.js";
import { optionName, slash } from "../discord/builders.js";
import { canPostIn } from "../discord/community.js";
import type { Command } from "../discord/types.js";
import { baseEmbed, FAMILY_COLORS } from "../embeds/common.js";
import { onboardingMessage } from "../embeds/onboarding.js";
import { localizations, t } from "../i18n/index.js";
import { log } from "../log.js";
import { errorLabel } from "../managers/poster.js";
import type { CommunityPatch, CommunitySettings } from "../site/community.js";

/**
 * `/community`, the official server's settings for `/lfg` and the welcome
 * onboarding, registered in that server only and limited to Manage Server
 * (checked again here: a server can override a command's default
 * permission). Subcommands:
 * - `lfg [channel] [voice-category]`: where posts go, where their voice
 *   channels are created; an option left out clears it;
 * - `welcome [channel] [dm]`: where newcomers are greeted (or by direct
 *   message when no channel is set and `dm` is on);
 * - `panel`: posts the role pickers here, for the members already in;
 * - `show`: the current settings.
 */

type Sub = "lfg" | "welcome" | "panel" | "show";

const sub = (name: Sub) => (s: SlashCommandSubcommandBuilder) =>
  s
    .setName(t("en", `commands.community.sub.${name}.name`))
    .setNameLocalizations(localizations(`commands.community.sub.${name}.name`))
    .setDescription(t("en", `commands.community.sub.${name}.description`))
    .setDescriptionLocalizations(localizations(`commands.community.sub.${name}.description`));

const channelOption = (option: string, types: ChannelType[]) => (o: SlashCommandChannelOption) =>
  o
    .setName(optionName("community", option))
    .setNameLocalizations(localizations(`commands.community.options.${option}.name`))
    .setDescription(t("en", `commands.community.options.${option}.description`))
    .setDescriptionLocalizations(localizations(`commands.community.options.${option}.description`))
    .addChannelTypes(...(types as never[]));

const boolOption = (option: string) => (o: SlashCommandBooleanOption) =>
  o
    .setName(optionName("community", option))
    .setNameLocalizations(localizations(`commands.community.options.${option}.name`))
    .setDescription(t("en", `commands.community.options.${option}.description`))
    .setDescriptionLocalizations(localizations(`commands.community.options.${option}.description`));

const TEXT = [ChannelType.GuildText, ChannelType.GuildAnnouncement];

const subName = (name: Sub) => t("en", `commands.community.sub.${name}.name`);

export const community: Command = {
  key: "community",
  ephemeral: true,
  guildOnly: true,
  supportOnly: true,
  data: () =>
    slash("community", { guildOnly: true })
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((s) => sub("lfg")(s).addChannelOption(channelOption("channel", TEXT)).addChannelOption(channelOption("category", [ChannelType.GuildCategory])))
      .addSubcommand((s) => sub("welcome")(s).addChannelOption(channelOption("channel", TEXT)).addBooleanOption(boolOption("dm")))
      .addSubcommand((s) => sub("panel")(s))
      .addSubcommand((s) => sub("show")(s))
      .toJSON(),
  async execute(interaction, ctx) {
    const community = ctx.services.community;
    if (!community || !interaction.inCachedGuild()) {
      await interaction.editReply({ content: ctx.t("ui.community.unavailable") });
      return;
    }
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.editReply({ content: ctx.t("ui.common.noPermission") });
      return;
    }
    const guild = interaction.guild;
    const name = interaction.options.getSubcommand(true);
    const channel = () => interaction.options.getChannel(optionName("community", "channel"))?.id ?? null;
    const warnings: string[] = [];
    let settings: CommunitySettings;

    if (name === subName("panel")) {
      if (!canPostIn(guild, interaction.channelId)) {
        await interaction.editReply({ content: ctx.t("ui.community.cannotPost", { channel: `<#${interaction.channelId}>` }) });
        return;
      }
      try {
        await interaction.client.rest.post(Routes.channelMessages(interaction.channelId), { body: onboardingMessage(ctx, guild.id) });
        await interaction.editReply({ content: ctx.t("ui.community.panelPosted") });
      } catch (error) {
        log.warn("onboarding panel not posted", { error: errorLabel(error) });
        await interaction.editReply({ content: ctx.t("ui.community.cannotPost", { channel: `<#${interaction.channelId}>` }) });
      }
      return;
    }

    if (name === subName("lfg") || name === subName("welcome")) {
      const patch: CommunityPatch =
        name === subName("lfg")
          ? { lfgChannelId: channel(), lfgVoiceCategoryId: interaction.options.getChannel(optionName("community", "category"))?.id ?? null }
          : { onboardingChannelId: channel(), onboardingDm: interaction.options.getBoolean(optionName("community", "dm")) ?? false };
      settings = await community.api.update(guild.id, patch);
      for (const id of [settings.lfgChannelId, settings.onboardingChannelId]) {
        if (id && !canPostIn(guild, id)) warnings.push(ctx.t("ui.community.cannotPost", { channel: `<#${id}>` }));
      }
      const me = guild.members.me;
      if (settings.lfgVoiceCategoryId && me) {
        const category = guild.channels.cache.get(settings.lfgVoiceCategoryId);
        if (!category?.permissionsFor(me)?.has(PermissionFlagsBits.ManageChannels)) warnings.push(ctx.t("ui.community.needsManageChannels"));
      }
      if ((settings.onboardingChannelId || settings.onboardingDm) && me && !me.permissions.has(PermissionFlagsBits.ManageRoles)) {
        warnings.push(ctx.t("ui.community.needsManageRoles"));
      }
    } else {
      settings = await community.api.settings(guild.id);
    }

    const off = ctx.t("ui.community.off");
    const at = (id: string | null) => (id ? `<#${id}>` : off);
    const embed = baseEmbed(ctx, FAMILY_COLORS.setup)
      .setTitle(ctx.t("ui.community.title"))
      .addFields(
        { name: ctx.t("ui.community.lfgChannel"), value: settings.lfgChannelId ? at(settings.lfgChannelId) : ctx.t("ui.community.anyChannel"), inline: true },
        { name: ctx.t("ui.community.lfgCategory"), value: at(settings.lfgVoiceCategoryId), inline: true },
        { name: ctx.t("ui.community.welcomeChannel"), value: at(settings.onboardingChannelId), inline: true },
        { name: ctx.t("ui.community.welcomeDm"), value: settings.onboardingDm ? ctx.t("ui.community.on") : off, inline: true },
        { name: ctx.t("ui.community.roles"), value: String(Object.keys(settings.onboardingRoles).length), inline: true },
      );
    if (warnings.length) embed.setDescription(warnings.join("\n"));
    await interaction.editReply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
