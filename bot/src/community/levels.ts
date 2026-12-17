import { ActionRowBuilder, ButtonBuilder, ButtonStyle, type APIEmbed, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { baseEmbed, clip, COLORS, linkButton, plain, withDex, type View } from "../embeds/common.js";
import type { LevelBoard, MemberActivity } from "../site/levels.js";
import { parisTime } from "./schedule.js";

/**
 * Activity levels and streak reminders, pure: role names, the posts, the
 * DM and the timing. The XP and the curve live on the site
 * (`src/lib/community-levels/logic.ts`); the bot shows what it is told.
 */

/** Roles come at these levels (the site's milestones). */
export const LEVEL_MILESTONES = [5, 10, 20, 35, 50] as const;
export const LEVEL_COLORS: Record<number, number> = { 5: 0x7a86a8, 10: 0x3fb37f, 20: 0x2b7fe0, 35: 0x8f6ee6, 50: 0xe0a92e };

/** The DM's "stop reminders" button: `streak:off`. */
export const STREAK_PREFIX = "streak";
/** Reminders go out from this hour (Paris), and not after the next one. */
export const REMINDER_HOUR = 20;
export const REMINDER_LAST_HOUR = 22;

export function levelRoleName(view: View, milestone: number): string {
  return view.t(`community.levels.roles.${milestone}`).slice(0, 100);
}

/** `▰▰▰▱▱▱▱▱▱▱` for the way from this level to the next. */
export function progressBar(xp: number, from: number, to: number, width = 10): string {
  const share = to > from ? Math.min(1, Math.max(0, (xp - from) / (to - from))) : 0;
  const full = Math.round(share * width);
  return "▰".repeat(full) + "▱".repeat(width - full);
}

/** The roles to give and take so a member holds only their milestone's. */
export function levelRoleChange(held: readonly string[], roles: Record<string, string>, milestone: number): { add: string | null; remove: string[] } {
  const target = roles[String(milestone)] ?? null;
  const ours = new Set(Object.values(roles));
  return { add: target && !held.includes(target) ? target : null, remove: held.filter((id) => ours.has(id) && id !== target) };
}

/** `/profile`'s level and streak lines. */
export function activityEmbed(view: View, a: MemberActivity, name: string): APIEmbed {
  const inLevel = a.xp - a.levelXp;
  const lines = [
    view.t("community.levels.profileLevel", { level: a.level, xp: a.xp }),
    `${progressBar(a.xp, a.levelXp, a.nextXp)} ${inLevel}/${a.nextXp - a.levelXp}`,
    a.streak.days
      ? view.t(a.streak.playedToday ? "community.levels.streakToday" : "community.levels.streakOpen", { days: a.streak.days })
      : view.t("community.levels.streakNone"),
  ];
  return baseEmbed(view, COLORS.azure)
    .setTitle(clip(view.t("community.levels.profileTitle", { name: plain(name) }), 256))
    .setDescription(lines.join("\n"))
    .toJSON();
}

const MEDALS = ["🥇", "🥈", "🥉"];

export function boardEmbed(view: View, board: LevelBoard, guildName: string): APIEmbed {
  const lines = board.entries.length
    ? board.entries.map((e) => `${MEDALS[e.rank - 1] ?? `**${e.rank}.**`} <@${e.discordUserId}> — ${view.t("community.levels.boardLine", { level: e.level, xp: e.xp })}`)
    : [view.t("community.levels.boardEmpty")];
  if (board.entries.length) {
    lines.push("", board.me ? view.t("community.levels.me", { rank: board.me.rank, level: board.me.level, xp: board.me.xp }) : view.t("community.levels.meNone"));
  }
  lines.push("", view.t("community.levels.how"));
  const embed = baseEmbed(view, COLORS.azure)
    .setTitle(clip(view.t("community.levels.boardTitle", { server: plain(guildName) }), 256))
    .setDescription(clip(lines.join("\n"), 4096));
  return withDex(view, embed, board.entries.length ? "victoire" : "surpris").toJSON();
}

/** The level-up post: the member shown, not pinged. */
export function levelUpPost(view: View, userId: string, level: number, role: { name: string; id: string | null }): RESTPostAPIChannelMessageJSONBody {
  const roleText = role.id ? `<@&${role.id}>` : `**${plain(role.name)}**`;
  const embed = baseEmbed(view, LEVEL_COLORS[level] ?? COLORS.brand).setDescription(view.t("community.levels.levelUp", { user: `<@${userId}>`, level, role: roleText }));
  return { embeds: [withDex(view, embed, "victoire").toJSON()], allowed_mentions: { parse: [] } };
}

/** The evening DM: the streak, when it ends, a way to play and a way to stop them. */
export function reminderMessage(view: View, streak: number, endsAt: number, playUrl: string): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(view.t("community.streaks.title", { days: streak }))
    .setDescription(view.t("community.streaks.body", { days: streak, end: `<t:${Math.floor(endsAt / 1000)}:R>` }));
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    linkButton(view.t("community.streaks.play"), playUrl),
    new ButtonBuilder().setCustomId(`${STREAK_PREFIX}:off`).setStyle(ButtonStyle.Secondary).setLabel(view.t("community.streaks.stop")),
  );
  return { embeds: [withDex(view, embed, "idee").toJSON()], components: [row.toJSON()], allowed_mentions: { parse: [] } };
}

/** Today's game day (UTC) when reminders are due now, in the Paris evening; else null. */
export function reminderDay(now: number): string | null {
  const { hour } = parisTime(now);
  return hour >= REMINDER_HOUR && hour <= REMINDER_LAST_HOUR ? new Date(now).toISOString().slice(0, 10) : null;
}

/** When today's games end: the next UTC midnight. */
export function dayEnd(now: number): number {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

/** Where the DM's button leads: the server's MLBBdle channel, else the server. */
export function playUrl(guildId: string, channelId: string | null): string {
  return `https://discord.com/channels/${guildId}${channelId ? `/${channelId}` : ""}`;
}
