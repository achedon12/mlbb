import { shiftDay } from "@/lib/quiz";

/**
 * The weekly stats report: which week is due, the webhook address, and the Discord embeds built from the
 * figures. No I/O here (see `weekly-report-server.ts`). The report is in French: it is for the owner.
 */

const HOSTS = new Set(["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"]);
const WEBHOOK_PATH = /^\/api(?:\/v\d{1,2})?\/webhooks\/(\d{17,20})\/([\w-]{20,100})$/;

/** The normalised address, or null: https, Discord's own hosts, a webhook path, nothing else (no query, port, user). */
export function parseWebhookUrl(raw: string): string | null {
  const text = raw.trim();
  if (text.length > 300) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !HOSTS.has(url.hostname) || url.port || url.username || url.password || url.search || url.hash) return null;
  const match = WEBHOOK_PATH.exec(url.pathname);
  return match ? `https://${url.hostname}/api/webhooks/${match[1]}/${match[2]}` : null;
}

/** The only part of the address ever shown again. */
export const webhookTail = (url: string) => url.slice(-4);

export interface ReportWeek {
  /** Monday, the key of the week (Paris). */
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
}

const PARIS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const SEND_HOUR = 8;

/** The last whole Monday–Sunday week (Paris) whose report is due: from Monday 08:00, the week just ended. */
export function dueWeek(now: Date): ReportWeek {
  const part = Object.fromEntries(PARIS.formatToParts(now).map((p) => [p.type, p.value]));
  const today = `${part.year}-${part.month}-${part.day}`;
  const weekday = WEEKDAYS.indexOf(part.weekday);
  const monday = shiftDay(today, -weekday);
  const from = shiftDay(monday, weekday === 0 && Number(part.hour) < SEND_HOUR ? -14 : -7);
  return { from, to: shiftDay(from, 6), previousFrom: shiftDay(from, -7), previousTo: shiftDay(from, -1) };
}

export interface Pair {
  current: number;
  previous: number;
}

export interface PageChange {
  path: string;
  current: number;
  previous: number;
}

export interface GameFigures {
  name: string;
  /** Started (daily games only: MLBBdle and the quiz only tell the end). */
  started: Pair | null;
  finished: Pair;
  /** What "finished" means for this game, in the report. */
  unit: string;
}

export interface WeekFigures {
  week: ReportWeek;
  visits: Pair;
  /** Null when Matomo does not count unique visitors over a range. */
  visitors: Pair | null;
  pageViews: Pair;
  /** Returning visits over visits. */
  returning: { current: number | null; previous: number | null };
  topPages: PageChange[];
  drops: PageChange[];
  games: GameFigures[];
  discordJoins: Pair;
  /** Null when the bot did not answer. */
  guilds: number | null;
}

/** Most viewed pages, and those that lost the most views (a page off the current list counts zero). */
const OTHERS = / - Others$/;

export function pageChanges(now: { path: string; views: number }[], before: { path: string; views: number }[], top = 5, drops = 3, floor = 20) {
  const fold = (rows: { path: string; views: number }[]) => {
    const out = new Map<string, number>();
    // Matomo folds the long tail of a folder into "<folder> - Others": not a page.
    for (const r of rows) if (!OTHERS.test(r.path)) out.set(r.path, (out.get(r.path) ?? 0) + r.views);
    return out;
  };
  const current = fold(now);
  const previous = fold(before);
  const row = (path: string): PageChange => ({ path, current: current.get(path) ?? 0, previous: previous.get(path) ?? 0 });
  return {
    topPages: [...current.keys()].map(row).sort((a, b) => b.current - a.current).slice(0, top),
    drops: [...previous.keys()]
      .map(row)
      .filter((r) => r.previous >= floor && r.current < r.previous)
      .sort((a, b) => b.previous - b.current - (a.previous - a.current))
      .slice(0, drops),
  };
}

const NUMBER = new Intl.NumberFormat("fr-FR");
const n = (value: number) => NUMBER.format(Math.round(value));
const percent = (ratio: number) => `${Math.round(ratio * 100)} %`;

/** "▲ 12 %", "▼ 3 %", "=" or "nouveau" against the week before. */
export function change({ current, previous }: Pair): string {
  if (previous === 0) return current > 0 ? "nouveau" : "=";
  const ratio = (current - previous) / previous;
  const rounded = Math.round(ratio * 100);
  if (rounded === 0) return "=";
  return `${rounded > 0 ? "▲" : "▼"} ${Math.abs(rounded)} %`;
}

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const DAY_YEAR = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const date = (day: string, year = false) => (year ? DAY_YEAR : DAY).format(new Date(`${day}T00:00:00Z`));

/** In a code span: a path cannot break the markdown, and a long one is cut. */
const path = (p: string) => `\`${(p.length > 60 ? `${p.slice(0, 59)}…` : p).replace(/`/g, "'")}\``;

export const EMBED_COLOR = 0xe6b450;

export interface DiscordEmbed {
  title: string;
  description?: string;
  color: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string };
}

/** Two embeds: the audience, then the daily games. Within Discord's limits whatever the figures. */
export function buildReportEmbeds(f: WeekFigures, siteUrl: string): DiscordEmbed[] {
  const line = (label: string, value: string, pair: Pair | null) => `**${label}** · ${value}${pair ? ` (${change(pair)})` : ""}`;
  const returning =
    f.returning.current === null
      ? null
      : `**Visites de fidèles** · ${percent(f.returning.current)}${f.returning.previous === null ? "" : ` (${percent(f.returning.previous)} la semaine d'avant)`}`;
  const audience = [
    line("Visites", n(f.visits.current), f.visits),
    f.visitors && line("Visiteurs uniques", n(f.visitors.current), f.visitors),
    line("Pages vues", n(f.pageViews.current), f.pageViews),
    returning,
    line("Clics « rejoindre le Discord »", n(f.discordJoins.current), f.discordJoins),
    f.guilds === null ? null : `**Serveurs du bot** · ${n(f.guilds)}`,
  ].filter(Boolean);
  const fields = [
    f.topPages.length > 0 && {
      name: "Pages les plus vues",
      value: f.topPages.map((p, i) => `${i + 1}. ${path(p.path)} · ${n(p.current)} (${change(p)})`).join("\n"),
    },
    f.drops.length > 0 && {
      name: "Plus fortes baisses",
      value: f.drops.map((p) => `${path(p.path)} · ${n(p.previous)} → ${n(p.current)}`).join("\n"),
    },
  ].filter((x): x is { name: string; value: string } => Boolean(x));

  const games = f.games.map((g) =>
    g.started
      ? `**${g.name}** · ${n(g.started.current)} lancées, ${n(g.finished.current)} ${g.unit} (${change(g.finished)})`
      : `**${g.name}** · ${n(g.finished.current)} ${g.unit} (${change(g.finished)})`,
  );
  const span = `du ${date(f.week.from)} au ${date(f.week.to, true)}`;
  return [
    {
      title: `📊 MLBBDex · semaine ${span}`,
      description: audience.join("\n").slice(0, 4000),
      color: EMBED_COLOR,
      fields: fields.map((x) => ({ ...x, value: x.value.slice(0, 1000) })),
    },
    {
      title: "🎮 Jeux du jour",
      description: (games.length ? games.join("\n") : "Aucune partie enregistrée.").slice(0, 4000),
      color: EMBED_COLOR,
      footer: { text: `Comparé à la semaine du ${date(f.week.previousFrom)} au ${date(f.week.previousTo)} · ${siteUrl.replace(/^https?:\/\//, "")}` },
    },
  ];
}
