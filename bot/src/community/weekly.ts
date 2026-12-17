import type { RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { baseEmbed, clip, COLORS, plain, withDex, type View } from "../embeds/common.js";
import type { WeeklyEntry } from "../site/predictions.js";
import { dayLabel } from "./predictions.js";

/**
 * The week's champions of the daily games in the official server, pure:
 * when the week's post is due, who gets the role, whom it is taken from,
 * and the message. The manager (`managers/community.ts`) does the rest.
 */

/** The official server's time. */
export const TIME_ZONE = "Europe/Paris";
/** Monday, from this hour (Paris): the week before is over everywhere, and members are awake. */
export const WEEKLY_HOUR = 9;
/** The role goes to the top three; ties at the third place share it, up to this many members. */
export const PODIUM = 3;
export const MAX_CHAMPIONS = 5;
/** The champions' role colour: the site's gold. */
export const CHAMPION_COLOR = 0xe0a92e;

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Paris day (YYYY-MM-DD), weekday (1 for Monday … 7) and hour of an instant. */
export function parisTime(now: number): { day: string; weekday: number; hour: number } {
  const p = Object.fromEntries(parts.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, weekday: WEEKDAYS.indexOf(p.weekday ?? "") + 1, hour: Number(p.hour) };
}

export function shiftDay(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * The week whose champions are due now (its Monday): from Monday 9:00 in
 * Paris to the end of Tuesday, so a bot down on Monday catches up, but a
 * first start later in the week does not crown a stale week.
 */
export function dueWeek(now: number): string | null {
  const { day, weekday, hour } = parisTime(now);
  if (weekday > 2 || (weekday === 1 && hour < WEEKLY_HOUR)) return null;
  const thisMonday = shiftDay(day, 1 - weekday);
  return shiftDay(thisMonday, -7);
}

/** The week's champions: the podium (with at least a point), ties at the third place included, five at most. */
export function champions(entries: WeeklyEntry[]): WeeklyEntry[] {
  return entries.filter((e) => e.rank <= PODIUM && e.points > 0).slice(0, MAX_CHAMPIONS);
}

/** Whom the role goes to and whom it is taken from: last week's holders who are not champions again. */
export function rotation(holders: readonly string[], winners: readonly string[]): { add: string[]; remove: string[]; keep: string[] } {
  const was = new Set(holders);
  const now = new Set(winners);
  return {
    add: [...now].filter((id) => !was.has(id)),
    remove: [...was].filter((id) => !now.has(id)),
    keep: [...now].filter((id) => was.has(id)),
  };
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** The Monday post: last week's leaderboard, streaks, and the champions. */
export function weeklyPost(view: View, week: string, entries: WeeklyEntry[], winners: WeeklyEntry[], role: { name: string; id: string | null }): RESTPostAPIChannelMessageJSONBody {
  const roleText = role.id ? `<@&${role.id}>` : `**${plain(role.name)}**`;
  const range = { from: dayLabel(view.locale, week), to: dayLabel(view.locale, shiftDay(week, 6)) };
  const lines = entries.length
    ? [
        winners.length
          ? view.t("community.weekly.winners", { names: winners.map((w) => `<@${w.discordUserId}>`).join(", "), role: roleText })
          : view.t("community.weekly.noWinners"),
        "",
        ...entries.map((e) => {
          const streak = e.streak >= 2 ? view.t("community.weekly.streak", { streak: e.streak }) : "";
          return `${MEDALS[e.rank - 1] ?? `**${e.rank}.**`} ${plain(e.discordUserName)} — ${view.t("community.weekly.line", { points: e.points, days: e.days })}${streak}`;
        }),
        "",
        view.t("community.weekly.howPoints"),
      ]
    : [view.t("community.weekly.empty")];
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("community.weekly.title", range), 256))
    .setURL(view.link("/mlbbdle"))
    .setDescription(clip(lines.join("\n"), 4096));
  withDex(view, embed, entries.length ? "victoire" : "surpris");
  // Mentions shown, nobody pinged.
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}
