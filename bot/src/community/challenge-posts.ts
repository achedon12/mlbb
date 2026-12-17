import type { RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { baseEmbed, clip, COLORS, plain, withDex, type View } from "../embeds/common.js";
import { VOTE_EMOJI, type Scored } from "./challenge-entries.js";
import { dayLabel } from "./i18n.js";
import { CHALLENGE_CLOSE_HOUR, shiftDay } from "./schedule.js";

/** The weekly challenge's messages, pure. */

/** Marks the bot's own post of a week, found again after a restart: the embed's link ends with it. */
export const challengeMarker = (week: string) => `#challenge-${week}`;

const range = (view: View, week: string) => ({ from: dayLabel(view.locale, week), to: dayLabel(view.locale, shiftDay(week, 6)) });

/** Monday's post: the challenge, how to enter and vote, and the heroes that fit when it has a hint. */
export function challengePost(view: View, week: string, challengeId: string, hints: readonly string[], role: string): RESTPostAPIChannelMessageJSONBody {
  const lines = [
    `## ${view.t(`events.challenges.${challengeId}`)}`,
    ...(hints.length ? [view.t("events.challenge.hint", { heroes: hints.map(plain).join(", ") })] : []),
    "",
    view.t("events.challenge.how", { hour: CHALLENGE_CLOSE_HOUR, emoji: VOTE_EMOJI, role: `**${plain(role)}**` }),
  ];
  const embed = baseEmbed(view, COLORS.violet)
    .setTitle(clip(view.t("events.challenge.title", range(view, week)), 256))
    .setURL(`${view.link("/tier-list/community")}${challengeMarker(week)}`)
    .setDescription(clip(lines.join("\n"), 4096));
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}

/** The thread's name: "Défi du 14 décembre". */
export function threadName(view: View, week: string): string {
  return clip(view.t("events.challenge.thread", { from: dayLabel(view.locale, week) }), 100);
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** Sunday's announcement: the winner and their role, the podium, a link to the winning entry. */
export function winnerPost(
  view: View,
  week: string,
  guildId: string,
  threadId: string | null,
  scored: readonly Scored[],
  winner: Scored | null,
  role: { name: string; id: string | null },
): RESTPostAPIChannelMessageJSONBody {
  const roleText = role.id ? `<@&${role.id}>` : `**${plain(role.name)}**`;
  const podium = [...scored]
    .filter((e) => e.votes > 0)
    .sort((a, b) => b.votes - a.votes || (a.messageId.length - b.messageId.length || (a.messageId < b.messageId ? -1 : 1)))
    .slice(0, 3);
  const link = (e: Scored) => (threadId ? ` · https://discord.com/channels/${guildId}/${threadId}/${e.messageId}` : "");
  const lines = !scored.length
    ? [view.t("events.challenge.noEntries")]
    : [
        winner ? view.t("events.challenge.winner", { user: `<@${winner.discordUserId}>`, votes: winner.votes, role: roleText }) : view.t("events.challenge.noWinner"),
        "",
        ...podium.map((e, i) => `${MEDALS[i]} <@${e.discordUserId}> — ${view.t("events.challenge.line", { votes: e.votes })}${link(e)}`),
        "",
        view.t("events.challenge.entries", { count: scored.length }),
      ];
  const embed = baseEmbed(view, COLORS.violet)
    .setTitle(clip(`${view.t("events.challenge.winnerTitle")} · ${range(view, week).from}`, 256))
    .setURL(`${view.link("/tier-list/community")}${challengeMarker(`${week}-result`)}`)
    .setDescription(clip(lines.join("\n"), 4096));
  withDex(view, embed, winner ? "victoire" : "surpris");
  // Mentions shown; only the winner is pinged.
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [], users: winner ? [winner.discordUserId] : [] } };
}
