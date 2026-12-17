import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type APIEmbed,
  type APIActionRowComponent,
  type APIComponentInMessageActionRow,
} from "discord.js";
import { isFull, openSlots, type LfgCloseReason, type LfgPost } from "../managers/lfg.js";
import { clip, COLORS, label, plain, type View } from "./common.js";

/**
 * An `/lfg` post: what the author wants to play, who joined (each with
 * their rank or lane role when they have one), when it closes, and the
 * buttons. Closed, it keeps the list, greyed, without buttons. Mentions in
 * an embed never ping; the message is also sent with every mention off.
 */

export const LFG_PREFIX = "lfg";
export const LFG_ACTIONS = ["join", "leave", "voice", "close"] as const;
export type LfgAction = (typeof LFG_ACTIONS)[number];
export const lfgButtonId = (action: LfgAction) => `${LFG_PREFIX}:${action}`;

export interface LfgMessage {
  embeds: APIEmbed[];
  components: APIActionRowComponent<APIComponentInMessageActionRow>[];
}

const memberLine = (index: number, m: { id: string; badge: string | null }) => `${index + 1}. <@${m.id}>${m.badge ? ` · <@&${m.badge}>` : ""}`;

export function lfgMessage(view: View, post: LfgPost, closed: LfgCloseReason | null, { voice = false } = {}): LfgMessage {
  const mode = label(view, "choices.lfgMode", post.mode);
  const total = post.slots + 1;
  const lines = post.members.map((m, i) => memberLine(i, m));
  if (!closed) for (let i = post.members.length; i < total; i++) lines.push(`${i + 1}. ${view.t("ui.lfg.freeSlot")}`);

  const embed = new EmbedBuilder()
    .setColor(closed ? COLORS.slate : isFull(post) ? COLORS.green : COLORS.azure)
    .setTitle(clip(view.t(closed ? "ui.lfg.titleClosed" : "ui.lfg.title", { mode }), 256))
    .setDescription(
      clip(
        [view.t("ui.lfg.by", { user: `<@${post.authorId}>` }), post.note ? `> ${plain(post.note)}` : null].filter(Boolean).join("\n"),
        4096,
      ),
    )
    .addFields(
      { name: view.t("ui.lfg.rank"), value: post.rank ? label(view, "choices.lfgRank", post.rank) : view.t("ui.lfg.anyRank"), inline: true },
      { name: view.t("ui.lfg.lane"), value: label(view, "choices.lfgLane", post.lane ?? "any"), inline: true },
      { name: view.t("ui.lfg.slots"), value: `${post.members.length}/${total}`, inline: true },
      { name: view.t("ui.lfg.players"), value: clip(lines.join("\n")) },
    );
  if (post.voiceChannelId && !closed) embed.addFields({ name: view.t("ui.lfg.voice"), value: `<#${post.voiceChannelId}>` });
  embed.addFields({
    name: view.t("ui.lfg.status"),
    value: closed ? view.t(`ui.lfg.closed.${closed}`) : view.t("ui.lfg.closesAt", { time: `<t:${Math.floor(post.expiresAt / 1000)}:R>` }),
  });

  if (closed) return { embeds: [embed.toJSON()], components: [] };
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(lfgButtonId("join")).setStyle(ButtonStyle.Success).setLabel(view.t("ui.lfg.join")).setDisabled(openSlots(post) === 0),
    new ButtonBuilder().setCustomId(lfgButtonId("leave")).setStyle(ButtonStyle.Secondary).setLabel(view.t("ui.lfg.leave")),
  );
  if (voice) row.addComponents(new ButtonBuilder().setCustomId(lfgButtonId("voice")).setStyle(ButtonStyle.Primary).setLabel(view.t("ui.lfg.voiceButton")));
  row.addComponents(new ButtonBuilder().setCustomId(lfgButtonId("close")).setStyle(ButtonStyle.Danger).setLabel(view.t("ui.lfg.close")));
  return { embeds: [embed.toJSON()], components: [row.toJSON()] };
}
