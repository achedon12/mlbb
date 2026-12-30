import { z } from "zod";
import { botStats } from "@/lib/bot/client";
import { botConfig } from "@/lib/bot/config";
import { seal, unseal } from "@/lib/bot/seal";
import { databaseConfigured, db } from "@/lib/db";
import { log, logError } from "@/lib/log";
import { site } from "@/lib/site";
import { matomoBulk, MatomoError, type Query } from "./matomo-client";
import { pagePath } from "./matomo";
import { buildReportEmbeds, dueWeek, EMBED_COLOR, pageChanges, parseWebhookUrl, webhookTail, type DiscordEmbed, type Pair, type ReportWeek, type WeekFigures } from "./weekly-report";

/**
 * Settings, figures and sending of the weekly report. The webhook address is sealed at rest, never logged nor
 * returned; only its last characters are.
 */

const ID = "weekly";
/** Sealed values carry an expiry: this one lasts until replaced. */
const SEAL_TTL_S = 50 * 365 * 86_400;
const SEND_TIMEOUT_MS = 15_000;
/** Each hour: the week is claimed once, so a slot down at 08:00 or a failed send is caught up later. */
const SCHEDULE = "5 * * * *";

export interface ReportSettings {
  configured: boolean;
  tail: string | null;
  enabled: boolean;
  lastWeek: string | null;
  lastSentAt: Date | null;
  lastError: string | null;
}

export async function readReportSettings(): Promise<ReportSettings> {
  const row = await db().weeklyReport.findUnique({ where: { id: ID } });
  return {
    configured: Boolean(row?.webhook),
    tail: row?.webhookTail ?? null,
    enabled: row?.enabled ?? false,
    lastWeek: row?.lastWeek ?? null,
    lastSentAt: row?.lastSentAt ?? null,
    lastError: row?.lastError ?? null,
  };
}

/** `url` left out keeps the saved one. False when the secret to seal it is missing. */
export async function saveReportSettings({ url, enabled }: { url?: string; enabled: boolean }, now = new Date()): Promise<boolean> {
  const config = botConfig();
  if (!config) return false;
  const webhook = url ? { webhook: seal(config.sessionSecret, "webhook", { url }, SEAL_TTL_S, now.getTime()), webhookTail: webhookTail(url), lastError: null } : {};
  await db().weeklyReport.upsert({
    where: { id: ID },
    create: { id: ID, enabled, updatedAt: now, ...webhook },
    update: { enabled, updatedAt: now, ...webhook },
  });
  return true;
}

export async function clearReportWebhook(now = new Date()): Promise<void> {
  await db().weeklyReport.updateMany({ where: { id: ID }, data: { webhook: null, webhookTail: null, enabled: false, lastError: null, updatedAt: now } });
}

async function savedWebhook(): Promise<{ url: string; enabled: boolean; lastWeek: string | null } | null> {
  const config = botConfig();
  const row = await db().weeklyReport.findUnique({ where: { id: ID } });
  if (!config || !row?.webhook) return null;
  const opened = z.object({ url: z.string() }).safeParse(unseal(config.sessionSecret, "webhook", row.webhook));
  const url = opened.success ? parseWebhookUrl(opened.data.url) : null;
  return url ? { url, enabled: row.enabled, lastWeek: row.lastWeek } : null;
}

/** The saved address, for the other alerts sent to the same channel. Never logged nor returned to a page. */
export async function reportWebhookUrl(): Promise<string | null> {
  return (await savedWebhook())?.url ?? null;
}

export class WebhookError extends Error {
  constructor(readonly status: number) {
    super(`discord webhook answered ${status}`);
  }
}

/** Throws a `WebhookError` (0: no answer). Mentions are off: a path in the report never pings anyone. */
export async function postWebhook(url: string, embeds: DiscordEmbed[], fetcher: typeof fetch = fetch): Promise<void> {
  let status = 0;
  try {
    const response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "MLBBDex", embeds, allowed_mentions: { parse: [] } }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    status = response.status;
  } catch {
    // The cause may quote the address: not kept.
    throw new WebhookError(0);
  }
  if (status < 200 || status >= 300) throw new WebhookError(status);
}

const count = z
  .union([z.number(), z.string().regex(/^\d+(\.\d+)?$/).transform(Number)])
  .pipe(z.number().min(0))
  .default(0);
const label = z.union([z.string(), z.number()]).transform((v) => String(v).slice(0, 300));
/** A range with no data is `[]`. */
const summary = <S extends z.ZodObject>(row: S) => z.union([row, z.array(z.unknown()).length(0).transform(() => null)]);
/** Left out by Matomo over a range unless enabled in its settings: no default, so "unknown" is not "zero". */
const uniques = z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).pipe(z.number().min(0)).optional();
const visitsRow = summary(z.object({ nb_visits: count, nb_uniq_visitors: uniques }));
const viewsRow = summary(z.object({ nb_pageviews: count }));
const returningRow = summary(z.object({ nb_visits_returning: count }));
const pageRows = z.array(z.object({ label, url: z.string().max(2_000).optional(), nb_hits: count }));
const eventRows = z.array(z.object({ label, nb_events: count, subtable: z.array(z.object({ label, nb_events: count })).default([]) }));

const read = <S extends z.ZodType>(raw: unknown, schema: S): z.infer<S> | null => {
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

type Events = z.infer<typeof eventRows>;
/** Events of a row (category or action) and, below it, of a name (action or event name). */
const eventsOf = (rows: Events | null, row: string, below?: (name: string) => boolean) => {
  const found = rows?.find((r) => r.label === row);
  if (!found) return 0;
  return below ? found.subtable.filter((s) => below(s.label)).reduce((n, s) => n + s.nb_events, 0) : found.nb_events;
};

const DAILY = [
  { id: "pick-ban", name: "Pick & Ban" },
  { id: "draft-spy", name: "Draft Spy" },
  { id: "exact-gold", name: "Exact Gold" },
];

/** One bulk request to Matomo, the guild count from the bot if it answers. */
export async function weekFigures(week: ReportWeek): Promise<WeekFigures> {
  const range = (from: string, to: string) => ({ period: "range", date: `${from},${to}` });
  const both = (query: Query): Query[] => [
    { ...query, ...range(week.from, week.to) },
    { ...query, ...range(week.previousFrom, week.previousTo) },
  ];
  const raw = await matomoBulk("site", [
    ...both({ method: "VisitsSummary.get" }),
    ...both({ method: "Actions.get" }),
    ...both({ method: "VisitFrequency.get" }),
    ...both({ method: "Actions.getPageUrls", flat: 1, filter_limit: 500 }),
    ...both({ method: "Events.getCategory", secondaryDimension: "eventAction", expanded: 1, filter_limit: 100 }),
    ...both({ method: "Events.getAction", secondaryDimension: "eventName", expanded: 1, filter_limit: 100 }),
  ]);
  const pair = <T,>(i: number, schema: z.ZodType<T>, pick: (row: NonNullable<T>) => number): Pair | null => {
    const [now, before] = [read(raw[i * 2], schema), read(raw[i * 2 + 1], schema)];
    if (now === null && before === null) return null;
    return { current: now ? pick(now) : 0, previous: before ? pick(before) : 0 };
  };
  const visits = pair(0, visitsRow, (r) => r.nb_visits);
  if (!visits) throw new MatomoError("unreadable");
  const visitors = [read(raw[0], visitsRow)?.nb_uniq_visitors, read(raw[1], visitsRow)?.nb_uniq_visitors];
  const views = pair(1, viewsRow, (r) => r.nb_pageviews) ?? { current: 0, previous: 0 };
  const returning = pair(2, returningRow, (r) => r.nb_visits_returning);
  const pages = (i: number) => read(raw[i], pageRows)?.map((r) => ({ path: pagePath(r), views: r.nb_hits })) ?? [];
  const [categories, previousCategories, actions, previousActions] = [read(raw[8], eventRows), read(raw[9], eventRows), read(raw[10], eventRows), read(raw[11], eventRows)];
  const ofCategory = (category: string, action: (l: string) => boolean): Pair => ({
    current: eventsOf(categories, category, action),
    previous: eventsOf(previousCategories, category, action),
  });
  const ofAction = (action: string, name: string): Pair => ({
    current: eventsOf(actions, action, (l) => l === name),
    previous: eventsOf(previousActions, action, (l) => l === name),
  });

  const config = botConfig();
  const guilds = config ? await botStats(config).then((s) => s.guildCount, () => null) : null;
  const rate = (returned: number | undefined, total: number) => (returned === undefined || total === 0 ? null : Math.min(1, returned / total));

  return {
    week,
    visits,
    visitors: visitors[0] === undefined ? null : { current: visitors[0], previous: visitors[1] ?? 0 },
    pageViews: views,
    returning: { current: rate(returning?.current, visits.current), previous: rate(returning?.previous, visits.previous) },
    ...pageChanges(pages(6), pages(7)),
    games: [
      ...DAILY.map((g) => ({ name: g.name, started: ofAction("Game start", g.id), finished: ofAction("Game end", g.id), unit: "finies" })),
      { name: "MLBBdle", started: null, finished: ofCategory("MLBBdle", (l) => l === "Solve"), unit: "énigmes résolues" },
      { name: "Quiz", started: null, finished: ofCategory("Quiz", (l) => l === "Finish"), unit: "quiz finis" },
    ],
    // Every placement's "… join" action ("Popup join", "Band join"…).
    discordJoins: ofCategory("Discord", (l) => /\bjoin$/i.test(l)),
    guilds,
  };
}

export type RunResult = { ok: true; week: string } | { ok: false; error: "unconfigured" | "already_sent" | "busy" | "matomo" | "webhook" | "storage" };

let running = false;

/**
 * `schedule`: only when on and the week not yet sent, claimed first (two slots run this at the same minute).
 * `admin`: now, whatever was sent; the week is marked sent all the same so the schedule does not repeat it.
 */
export async function runWeeklyReport(trigger: "schedule" | "admin", now = new Date()): Promise<RunResult> {
  if (running) return { ok: false, error: "busy" };
  running = true;
  const week = dueWeek(now);
  let claimed: { previous: string | null } | null = null;
  try {
    const saved = await savedWebhook();
    if (!saved || (trigger === "schedule" && !saved.enabled)) return { ok: false, error: "unconfigured" };
    const where = trigger === "schedule" ? { id: ID, enabled: true, OR: [{ lastWeek: null }, { lastWeek: { lt: week.from } }] } : { id: ID };
    const { count: taken } = await db().weeklyReport.updateMany({ where, data: { lastWeek: week.from } });
    if (taken !== 1) return { ok: false, error: "already_sent" };
    claimed = { previous: saved.lastWeek };

    const figures = await weekFigures(week);
    await postWebhook(saved.url, buildReportEmbeds(figures, site.url));
    await db().weeklyReport.update({ where: { id: ID }, data: { lastSentAt: now, lastError: null } });
    await log("info", "weekly report sent", { week: week.from, trigger });
    return { ok: true, week: week.from };
  } catch (error) {
    const kind = error instanceof MatomoError ? "matomo" : error instanceof WebhookError ? "webhook" : "storage";
    const detail = error instanceof MatomoError ? `Matomo: ${error.reason}` : error instanceof WebhookError ? `Discord: ${error.status || "no answer"}` : "storage";
    // Released for the next round, unless another run took the week since.
    if (claimed) {
      await db()
        .weeklyReport.updateMany({ where: { id: ID, lastWeek: week.from }, data: { lastWeek: claimed.previous } })
        .catch(() => undefined);
    }
    await db()
      .weeklyReport.updateMany({ where: { id: ID }, data: { lastError: `${now.toISOString().slice(0, 16)} ${detail}`.slice(0, 300) } })
      .catch(() => undefined);
    await logError("weekly report not sent", error instanceof WebhookError || error instanceof MatomoError ? new Error(detail) : error, { week: week.from, trigger });
    return { ok: false, error: kind };
  } finally {
    running = false;
  }
}

/** A short message to check the address. */
export async function testWebhook(): Promise<"ok" | "unconfigured" | "failed"> {
  const saved = await savedWebhook();
  if (!saved) return "unconfigured";
  try {
    await postWebhook(saved.url, [
      { title: "✅ Webhook du rapport hebdomadaire", description: "Le rapport des statistiques de MLBBDex arrivera ici chaque lundi vers 8 h (heure de Paris).", color: EMBED_COLOR },
    ]);
    return "ok";
  } catch {
    return "failed";
  }
}

type Schedule = (expression: string, task: () => Promise<unknown>, options: { timezone: string; name: string; noOverlap: boolean }) => unknown;

export async function startWeeklyReport(schedule?: Schedule): Promise<void> {
  if (!databaseConfigured() || !botConfig()) return;
  const register: Schedule = schedule ?? ((await import("node-cron")).schedule as unknown as Schedule);
  register(SCHEDULE, () => runWeeklyReport("schedule").catch(() => undefined), { timezone: "Europe/Paris", name: "weekly-report", noOverlap: true });
}
