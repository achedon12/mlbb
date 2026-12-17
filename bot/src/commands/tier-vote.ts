import { MessageFlags } from "discord.js";
import { eventT } from "../community/i18n.js";
import { lanePages, mergePicks, parseTierVoteId, pickerReply, MAX_PICKS, TIER_VOTE_PREFIX } from "../community/tier-vote.js";
import type { ComponentHandler, Context } from "../discord/types.js";
import { communityEventsApi } from "../site/community-events.js";

/**
 * The buttons and menus of the official server's monthly tier list vote
 * (`community/tier-vote.ts`): a lane button opens the member's own picker
 * (ephemeral), its menus and its clear button save at once. Anywhere but the
 * official server (a copy of the post, a forwarded message) the bot answers
 * that the vote lives there. The site checks the month is still open and
 * every hero belongs to the lane.
 */

export const tierVoteHandler: ComponentHandler = {
  prefix: TIER_VOTE_PREFIX,
  async handle(interaction, ctx, args) {
    const view: Context = { ...ctx, t: (key, vars) => eventT(ctx.locale, key, vars) };
    const action = parseTierVoteId(args);
    const community = ctx.services.config.SUPPORT_GUILD_ID;
    const site = ctx.services.site;
    const say = async (key: string, vars?: Record<string, string | number>) => {
      const content = view.t(key, vars);
      if (interaction.deferred || interaction.replied) await interaction.followUp({ content, flags: MessageFlags.Ephemeral });
      else await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    };
    if (!action || !site || !community || interaction.guildId !== community) {
      await say("events.tierVote.elsewhere");
      return;
    }
    const api = communityEventsApi(site);
    const user = interaction.user.id;
    const name = ((interaction.member && "displayName" in interaction.member ? interaction.member.displayName : null) ?? interaction.user.displayName).slice(0, 64) || interaction.user.username;

    // A lane button answers with a new ephemeral picker; the picker's own parts update it in place.
    if (action.kind === "lane") await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    else await interaction.deferUpdate();

    const pages = lanePages(await ctx.services.data.heroes(), action.lane);
    let answer;
    if (action.kind === "lane") {
      answer = await api.picks(action.month, user, action.lane);
    } else if (action.kind === "clear") {
      answer = await api.vote(action.month, user, name, action.lane, []);
    } else {
      const page = pages[action.page];
      if (!page || !interaction.isStringSelectMenu()) {
        await say("events.tierVote.closed");
        return;
      }
      const current = await api.picks(action.month, user, action.lane);
      if (current.status !== "ok") {
        await say("events.tierVote.closed");
        return;
      }
      const next = mergePicks(current.heroes, page.map((h) => h.slug), interaction.values);
      if (!next) {
        // The menu still shows the refused selection: drawn again from what is saved.
        await interaction.editReply(pickerReply(view, action.month, action.lane, pages, current.heroes));
        await say("events.tierVote.tooMany", { max: MAX_PICKS });
        return;
      }
      answer = await api.vote(action.month, user, name, action.lane, next);
    }
    if (answer.status !== "ok") {
      if (action.kind === "lane") await interaction.editReply({ content: view.t("events.tierVote.closed") });
      else await say("events.tierVote.closed");
      return;
    }
    await interaction.editReply(pickerReply(view, action.month, action.lane, pages, answer.heroes));
  },
};
