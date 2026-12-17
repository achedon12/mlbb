import { MessageFlags } from "discord.js";
import { PREDICT_PREFIX, leaderboardReply, parseChoice, voteReply } from "../community/predictions.js";
import { slash } from "../discord/builders.js";
import type { Command, ComponentHandler, Context } from "../discord/types.js";
import { dexNote } from "../embeds/common.js";
import { t } from "../i18n/index.js";
import { predictionsApi } from "../site/predictions.js";

/**
 * Esports predictions, in any server: `/predictions leaderboard` (the
 * server's own predictors) and the buttons and menu of the "Who wins?"
 * posts, which the servers with a predictions channel get. One prediction
 * per member and match, from whichever server; outside a server the bot
 * answers that they live there.
 */

const K = "commands.predictions";

/** Predictions need a server and the site. */
export function inCommunity(ctx: Context, guildId: string | null): boolean {
  return Boolean(guildId) && Boolean(ctx.services.site);
}

export const predictions: Command = {
  key: "predictions",
  guildOnly: true,
  data: () =>
    slash("predictions", { guildOnly: true })
      .addSubcommand((s) =>
        s
          .setName(t(`${K}.sub.leaderboard.name`))
          .setDescription(t(`${K}.sub.leaderboard.description`))
      )
      .toJSON(),
  async execute(interaction, ctx) {
    if (!inCommunity(ctx, interaction.guildId) || !ctx.services.site) {
      await interaction.editReply({ embeds: [dexNote(ctx, ctx.t("community.predictions.elsewhere"))] });
      return;
    }
    const board = await predictionsApi(ctx.services.site).predictionBoard(interaction.user.id, interaction.guildId!);
    await interaction.editReply({ embeds: [leaderboardReply(ctx, board)], allowedMentions: { parse: [] } });
  },
};

/** A team clicked, or an exact score picked, on a "Who wins?" post. */
export const predictHandler: ComponentHandler = {
  prefix: PREDICT_PREFIX,
  async handle(interaction, ctx, args) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (!inCommunity(ctx, interaction.guildId) || !ctx.services.site) {
      await interaction.editReply({ content: ctx.t("community.predictions.elsewhere") });
      return;
    }
    const choice = parseChoice(args, interaction.isStringSelectMenu() ? interaction.values : []);
    if (!choice) {
      await interaction.editReply({ content: ctx.t("community.predictions.invalidReply") });
      return;
    }
    const name = (interaction.member && "displayName" in interaction.member ? interaction.member.displayName : null) ?? interaction.user.displayName;
    const answer = await predictionsApi(ctx.services.site).vote({
      ...choice,
      guildId: interaction.guildId!,
      discordUserId: interaction.user.id,
      discordUserName: name.slice(0, 64) || interaction.user.username,
    });
    const content =
      answer.status === "ok"
        ? voteReply(ctx, answer.choice, answer.teamA, answer.teamB, answer.startsAt)
        : ctx.t(`community.predictions.${answer.status}Reply`);
    await interaction.editReply({ content, allowedMentions: { parse: [] } });
  },
};
