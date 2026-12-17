import type { EmbedBuilder, RESTPostAPIChannelMessageJSONBody } from "discord.js";
import type { z } from "zod";
import type { Locale } from "../i18n/index.js";
import { PAYLOADS, type PostType } from "../site/schemas.js";
import { baseEmbed, clip, COLORS, openRow, plain, withDex, type View, makeView } from "./common.js";

/**
 * Announcement messages, posted by the manager over REST (no gateway needed).
 *
 * Mentions are locked down here, once: `allowed_mentions` parses nothing and
 * lists only the role the server configured, so a payload can never ping
 * @everyone, @here or anyone else, whatever text it carries.
 */

const COLOR_BY_TYPE: Record<PostType, number> = {
  patches: COLORS.green,
  skins: COLORS.brand,
  events: COLORS.azure,
  advanceServer: COLORS.night,
  esports: COLORS.blood,
  botUpdates: COLORS.brand,
};

/** Mention settings of every bot post: nothing, or exactly the configured role. */
export function allowedMentionsFor(roleId: string | null): RESTPostAPIChannelMessageJSONBody["allowed_mentions"] {
  return { parse: [], roles: roleId ? [roleId] : [], users: [], replied_user: false };
}

function withRole(roleId: string | null, body: RESTPostAPIChannelMessageJSONBody): RESTPostAPIChannelMessageJSONBody {
  return { ...body, ...(roleId ? { content: `<@&${roleId}>` } : {}), allowed_mentions: allowedMentionsFor(roleId) };
}

/**
 * The message of one announcement for one server, or null when the payload
 * does not have the shape of its type (the delivery is then marked failed).
 */
/** "2026-11" as "November 2026" in the locale; the raw value when it is not a month. */
export function monthName(month: string, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** "2026-12-01" as "1 December" in the locale; the raw value when it is not a day. */
export function dayName(day: string, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return day;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(date);
}

type GameEvent = NonNullable<z.infer<typeof PAYLOADS.events>["events"]>[number];

/** "StarLight pass: December 2026", or the event's own name. */
function eventLabel(view: View, e: GameEvent): string {
  const month = monthName(e.start.slice(0, 7), view.locale);
  if (e.kind === "starlight") return view.t("ui.announce.eventStarlight", { month });
  if (e.kind === "collector") return view.t("ui.announce.eventCollector", { month });
  return plain(e.name);
}

/**
 * Dates as the data knows them: start and end, the start alone, or the
 * month alone; then the skins it gives. Nothing the site did not send.
 */
function eventLines(view: View, e: GameEvent): string {
  const start = dayName(e.start, view.locale);
  const dates =
    e.start.length === 7
      ? view.t("ui.announce.eventDuring", { month: monthName(e.start, view.locale) })
      : e.end
        ? view.t("ui.announce.eventDates", { start, end: dayName(e.end, view.locale) })
        : view.t("ui.announce.eventFrom", { start });
  const skins = e.skins.map((s) => `• ${plain(s.heroName)} — ${plain(s.name)}`);
  if (e.more) skins.push(`-# ${view.t("ui.announce.eventMore", { count: e.more })}`);
  return [`📅 ${dates}`, ...skins].join("\n");
}

/** The events starting on a day: one alone fills the embed, several make a field each. */
function eventsEmbed(view: View, embed: EmbedBuilder, events: GameEvent[], day: string): void {
  const [only] = events;
  if (only && events.length === 1) {
    embed.setTitle(clip(eventLabel(view, only), 256)).setDescription(clip(eventLines(view, only), 4096));
    return;
  }
  embed
    .setTitle(clip(view.t("ui.announce.eventsTitle", { date: dayName(day, view.locale) }), 256))
    .addFields(events.slice(0, 10).map((e) => ({ name: clip(eventLabel(view, e), 256), value: clip(eventLines(view, e), 1024) })));
}

export function announcementMessage(
  type: PostType,
  payload: unknown,
  locale: Locale,
  roleId: string | null,
  siteUrl: string,
): RESTPostAPIChannelMessageJSONBody | null {
  const view = makeView(locale, siteUrl, `announce-${type}`);
  const embed = baseEmbed(view, COLOR_BY_TYPE[type]);
  let path: string;

  switch (type) {
    case "patches": {
      const p = PAYLOADS.patches.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      embed
        .setTitle(clip(view.t("ui.announce.patchTitle", { version: p.data.version }), 256))
        .setDescription(view.t("ui.announce.patchBody", p.data.counts));
      break;
    }
    case "skins": {
      const p = PAYLOADS.skins.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      embed
        .setTitle(clip(view.t("ui.announce.skinTitle", { name: p.data.name }), 256))
        .setDescription(view.t("ui.announce.skinBody", { hero: p.data.heroName }));
      const image = view.asset(p.data.image);
      if (image) embed.setImage(image);
      break;
    }
    case "events": {
      const p = PAYLOADS.events.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      if (p.data.events) {
        eventsEmbed(view, embed, p.data.events, p.data.day ?? p.data.events[0]?.start ?? p.data.month);
        const image = view.asset(p.data.image);
        if (image) embed.setImage(image);
        break;
      }
      // The monthly calendar post of before: the month, named in the server's language.
      const title = p.data.title ?? monthName(p.data.month, locale);
      embed.setTitle(clip(view.t("ui.announce.eventTitle", { title }), 256));
      if (p.data.count !== undefined) embed.setDescription(view.t("ui.announce.eventBody", { count: p.data.count }));
      break;
    }
    case "advanceServer": {
      const p = PAYLOADS.advanceServer.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      embed.setTitle(clip(view.t("ui.announce.advanceTitle", { version: p.data.version }), 256)).setDescription(view.t("ui.announce.advanceBody"));
      break;
    }
    case "esports": {
      const p = PAYLOADS.esports.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      const matches = p.data.matches ?? [];
      if ((p.data.kind === "reminder" || p.data.kind === "results") && matches.length) {
        const reminder = p.data.kind === "reminder";
        embed
          .setTitle(
            clip(
              view.t(reminder ? "ui.announce.esportsSoonTitle" : matches.length > 1 ? "ui.announce.esportsResultsTitle" : "ui.announce.esportsResultTitle", {
                name: p.data.name,
              }),
              256,
            ),
          )
          .setDescription(clip(esportsLines(view, matches, reminder, p.data.more ?? 0), 4096));
        if (reminder) embed.setColor(COLORS.brand);
        withDex(view, embed, reminder ? "carte" : "victoire");
        return withRole(roleId, { embeds: [embed.setURL(view.link(path)).toJSON()], components: [openRow(view, path).toJSON()] });
      }
      embed.setTitle(clip(view.t("ui.announce.esportsTitle", { name: p.data.name }), 256));
      if (p.data.winner) embed.setDescription(view.t("ui.announce.esportsWinner", { winner: plain(p.data.winner) }));
      break;
    }
    case "botUpdates": {
      const p = PAYLOADS.botUpdates.safeParse(payload);
      if (!p.success) return null;
      path = p.data.url;
      const items = p.data.items[locale] ?? p.data.items.en;
      embed
        .setTitle(view.t("ui.announce.updateTitle"))
        .setDescription(clip([...items.map((line) => `• ${line}`), "", `-# ${view.t("ui.announce.updateSettings")}`].join("\n"), 4096));
      break;
    }
  }
  embed.setURL(view.link(path));
  withDex(view, embed, "carte");
  return withRole(roleId, { embeds: [embed.toJSON()], components: [openRow(view, path).toJSON()] });
}

type EsportsMatch = NonNullable<z.infer<typeof PAYLOADS.esports>["matches"]>[number];

/** "<t:…:t>": a time every reader sees in their own time zone. */
const discordTime = (iso: string | null | undefined, style: "t" | "f") => {
  const ms = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(ms) ? `<t:${Math.floor(ms / 1000)}:${style}>` : null;
};

/**
 * One line per match. Before: its start (in the reader's time) and the two
 * teams. After: the score, the winner in bold. Each followed by its stage and
 * round as the source names them.
 */
export function esportsLines(view: View, matches: EsportsMatch[], reminder: boolean, more: number): string {
  const lines = matches.map((m) => {
    const [a, b] = [plain(m.teams[0]), plain(m.teams[1])];
    const where = [m.stage, m.round].filter(Boolean).map((x) => plain(x!)).join(" · ");
    let head: string;
    if (reminder) {
      const at = discordTime(m.at, "t");
      head = `${at ? `${at} · ` : ""}**${a}** ${view.t("ui.announce.esportsVs")} **${b}**`;
    } else if (m.score) {
      const [x, y] = m.score;
      head = `${m.winner === 1 ? `**${a}**` : a} ${x}–${y} ${m.winner === 2 ? `**${b}**` : b}`;
    } else {
      // A forfeit: no score, a winner.
      head = view.t("ui.announce.esportsForfeit", { winner: m.winner === 2 ? b : a, loser: m.winner === 2 ? a : b });
    }
    return where ? `${head}\n-# ${where}` : head;
  });
  if (more > 0) lines.push(view.t("ui.announce.esportsMore", { count: more }));
  const first = reminder ? discordTime(matches[0]?.at, "f") : null;
  return [...(first ? [view.t("ui.announce.esportsSoonBody", { time: first })] : []), ...lines].join("\n");
}

/** The dashboard's "send a test" post. */
export function testMessage(view: View): RESTPostAPIChannelMessageJSONBody {
  return withRole(null, {
    // The dashboard's settings work: Dex celebrates.
    embeds: [withDex(view, baseEmbed(view).setTitle(view.t("ui.announce.testTitle")).setDescription(view.t("ui.announce.testBody")).setURL(view.link("/bot")), "victoire").toJSON()],
  });
}
