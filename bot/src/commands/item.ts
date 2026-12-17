import { optionName, slash, stringOption } from "../discord/builders.js";
import type { Command } from "../discord/types.js";
import { openRow } from "../embeds/common.js";
import { itemEmbed } from "../embeds/game.js";
import { resolveByName, searchByName, toChoices } from "../search.js";
import { replyNotFound } from "./shared.js";

export const item: Command = {
  key: "item",
  data: () => slash("item").addStringOption(stringOption("item", "name", { required: true, autocomplete: true })).toJSON(),
  async autocomplete(interaction, ctx) {
    const items = (await ctx.services.data.items()).filter((i) => !i.removed);
    return toChoices(searchByName(items, String(interaction.options.getFocused())));
  },
  async execute(interaction, ctx) {
    const query = interaction.options.getString(optionName("item", "name"), true);
    const items = await ctx.services.data.items();
    const found = resolveByName(items, query);
    if (!found) return replyNotFound(interaction, ctx, query, items);
    await interaction.editReply({ embeds: [itemEmbed(ctx, found)], components: [openRow(ctx, `/items/${found.slug}`)] });
  },
};
