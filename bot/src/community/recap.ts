import { ActionRowBuilder, type ButtonBuilder, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { baseEmbed, clip, COLORS, linkButton, plain, withDex, type View } from "../embeds/common.js";
import { formatNumber } from "../i18n/index.js";
import type { WeeklyRecap } from "../site/recap.js";
import { matchDayLabel } from "./predictions.js";
import { mondayOf, parisInstant, parisTime, shiftDay } from "./schedule.js";

/**
 * A server's Sunday recap, pure: when it is due, the week's range, and the
 * post. The manager (`managers/weekly-recap.ts`) does the rest.
 */

/** Sunday from this hour (Paris): an hour after the weekly challenge's winner. */
export const RECAP_HOUR = 21;
/** A recap missed on Sunday is still posted on Monday before this hour. */
export const RECAP_LAST_HOUR = 12;

export const recapMarker = (week: string) => `#recap-${week}`;

/** The week (its Monday) whose recap is due now, or null. */
export function recapDue(now: number): string | null {
  const p = parisTime(now);
  if (p.weekday === 7 && p.hour >= RECAP_HOUR) return mondayOf(p.day);
  if (p.weekday === 1 && p.hour < RECAP_LAST_HOUR) return shiftDay(mondayOf(p.day), -7);
  return null;
}

/** The week in Paris, up to now: [Monday 00:00, min(now, next Monday 00:00)). */
export function recapRange(week: string, now: number): { from: number; to: number } {
  return { from: parisInstant(week, 0), to: Math.min(now, parisInstant(shiftDay(week, 7), 0)) };
}

/** Where the recap goes: the official server also gets its challenge and champions' role. */
export interface RecapPlace {
  official: boolean;
  /** The server's member count now, when Discord said. */
  members: number | null;
}

const MEDALS = ["🥇", "🥈", "🥉"];
const medal = (rank: number) => MEDALS[rank - 1] ?? `**${rank}.**`;

/** The recap: one embed, one field per section that has something to show. */
export function recapPost(view: View, week: string, recap: WeeklyRecap, place: RecapPlace): RESTPostAPIChannelMessageJSONBody {
  const fields: { name: string; value: string }[] = [];
  const t = view.t;

  if (recap.leaders.length) {
    const lines = recap.leaders.map((e) => `${medal(e.rank)} ${plain(e.discordUserName)} · ${t("community.recap.points", { points: e.points })}`);
    const note = place.official ? [t("community.recap.dailyNote")] : [];
    fields.push({ name: t("community.recap.dailyTitle"), value: [...lines, ...note].join("\n") });
  }
  if (recap.predictors.length) {
    const lines = recap.predictors.map(
      (p) => `${medal(p.rank)} ${plain(p.discordUserName)} · ${t("community.recap.predictorLine", { points: p.points, correct: p.correct, played: p.played })}`,
    );
    fields.push({ name: t("community.recap.predictionsTitle"), value: lines.join("\n") });
  }
  if (recap.challenge && place.official) {
    const name = recap.challenge.discordUserName ? plain(recap.challenge.discordUserName) : `<@${recap.challenge.discordUserId}>`;
    fields.push({ name: t("community.recap.challengeTitle"), value: t("community.recap.challengeLine", { name, votes: recap.challenge.votes === 1 ? t("community.recap.vote") : t("community.recap.votes", { count: recap.challenge.votes }) }) });
  }
  if (recap.hero) {
    const hero = `[${plain(recap.hero.name)}](${view.link(`/heroes/${recap.hero.slug}`)})`;
    fields.push({ name: t("community.recap.heroTitle"), value: t("community.recap.heroLine", { hero, rate: view.percent(recap.hero.pickRate) }) });
  }

  const server: string[] = [];
  if (place.members !== null) {
    const previous = recap.previousMembers;
    const change = previous === null ? "" : ` (${place.members >= previous ? "+" : ""}${formatNumber(place.members - previous)})`;
    server.push(t("community.recap.members", { count: formatNumber(place.members), change }));
  }
  if (recap.lfgPosts > 0) server.push(t("community.recap.lfg", { count: recap.lfgPosts }));
  if (recap.ticketsClosed > 0) server.push(t("community.recap.tickets", { count: recap.ticketsClosed }));
  if (server.length) fields.push({ name: t("community.recap.serverTitle"), value: server.join("\n") });

  const range = { from: matchDayLabel(week), to: matchDayLabel(shiftDay(week, 6)) };
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(t("community.recap.title", range), 256))
    .setURL(`${view.link("/")}${recapMarker(week)}`)
    .setDescription(t(fields.length ? "community.recap.intro" : "community.recap.empty"))
    .addFields(fields.map((f) => ({ name: clip(f.name, 256), value: clip(f.value, 1024) })));
  withDex(view, embed, fields.length ? "victoire" : "surpris");
  // Names shown, nobody pinged.
  return { embeds: [embed.toJSON()], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(linkButton(t("community.recap.button"), view.link("/"))).toJSON()], allowed_mentions: { parse: [] } };
}
