import type { ComponentHandler } from "../discord/types.js";
import { SITE_GAMES } from "../site/schemas.js";
import { deferEphemeral, playMlbbdle } from "./mlbbdle.js";
import { startQuiz } from "./quiz.js";

/**
 * The button of the daily posts: Play opens the game for whoever clicks,
 * privately; for the games played on the site, it answers with their rules.
 */
export const dailyPlayHandler: ComponentHandler = {
  prefix: "daily",
  async handle(interaction, ctx, [game = ""]) {
    if (!interaction.isButton()) return;
    await deferEphemeral(interaction);
    if ((SITE_GAMES as readonly string[]).includes(game)) {
      await interaction.editReply({ content: ctx.t(`ui.siteGames.${game}.rules`) });
    } else if (game === "quiz") await startQuiz(interaction, ctx);
    else await playMlbbdle(interaction, ctx, "classic", null);
  },
};
