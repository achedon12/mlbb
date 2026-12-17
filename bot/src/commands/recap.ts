import { ChannelType, PermissionFlagsBits } from "discord.js";
import { optionName, slash } from "../discord/builders.js";
import { canPostIn } from "../discord/community.js";
import type { Command } from "../discord/types.js";
import { baseEmbed, FAMILY_COLORS } from "../embeds/common.js";
import { t } from "../i18n/index.js";
import { log } from "../log.js";
import { errorLabel } from "../managers/poster.js";
import { recapApi } from "../site/recap.js";
import { RECAP_HOUR } from "../community/recap.js";

/**
 * `/recap [channel]`: where this server's weekly recap is posted on Sunday
 * evening; no channel turns it off. Manage Server, checked again here (a
 * server can override a command's default permission).
 */
export const recap: Command = {
  key: "recap",
  ephemeral: true,
  guildOnly: true,
  data: () =>
    slash("recap", { guildOnly: true })
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addChannelOption((o) =>
        o
          .setName(optionName("recap", "channel"))
          .setDescription(t("commands.recap.options.channel.description"))
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      )
      .toJSON(),
  async execute(interaction, ctx) {
    if (!interaction.guildId || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.editReply({ content: ctx.t("ui.common.noPermission") });
      return;
    }
    const site = ctx.services.site;
    if (!site) {
      await interaction.editReply({ content: ctx.t("ui.common.unavailable") });
      return;
    }
    const wanted = interaction.options.getChannel(optionName("recap", "channel"))?.id ?? null;
    let saved: string | null;
    try {
      saved = await recapApi(site).setChannel(interaction.guildId, wanted);
    } catch (error) {
      log.warn("recap channel not saved", { guild: interaction.guildId, error: errorLabel(error) });
      await interaction.editReply({ content: ctx.t("ui.common.siteDown") });
      return;
    }
    const lines = [saved ? ctx.t("ui.recap.on", { channel: `<#${saved}>`, hour: RECAP_HOUR }) : ctx.t("ui.recap.off")];
    if (saved && interaction.inCachedGuild() && !canPostIn(interaction.guild, saved)) lines.push(ctx.t("ui.recap.cannotPost"));
    const embed = baseEmbed(ctx, FAMILY_COLORS.setup).setTitle(ctx.t("ui.recap.title")).setDescription(lines.join("\n\n"));
    await interaction.editReply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
