import type { Prisma } from "@/generated/prisma/client";
import { databaseConfigured, db } from "@/lib/db";
import { setErrorSink } from "@/lib/log";
import { site } from "@/lib/site";
import { createThrottle, describeError, ERROR_RETENTION_DAYS, overflowEntry, type ErrorEntry, type ErrorSource, type ErrorStatus } from "./errors";
import type { DiscordEmbed } from "./weekly-report";
import { postWebhook, reportWebhookUrl } from "./weekly-report-server";

/**
 * The errors kept in the database for the admin's Errors page. Best effort all along: a write that fails is
 * dropped with one line on standard output, never through `log()` (which would record it again).
 */

const DAY_MS = 24 * 3600 * 1000;

/**
 * Browser reports come from a public route, from any number of addresses: new browser groups are created at
 * most 20 an hour (per process) and while fewer than 500 are open. Past either, they join `browser:overflow`.
 */
export const BROWSER_NEW_PER_HOUR = 20;
export const BROWSER_OPEN_MAX = 500;
const browserNew = { start: 0, count: 0 };

async function browserRoomFor(now: Date): Promise<boolean> {
  const at = now.getTime();
  if (at - browserNew.start >= 3600_000) Object.assign(browserNew, { start: at, count: 0 });
  if (browserNew.count >= BROWSER_NEW_PER_HOUR) return false;
  // Reserved before the await, so concurrent writes cannot all pass; given back if refused.
  browserNew.count += 1;
  const window = browserNew.start;
  const release = () => {
    if (browserNew.start === window && browserNew.count > 0) browserNew.count -= 1;
  };
  try {
    if ((await db().errorGroup.count({ where: { source: "browser", resolvedAt: null } })) < BROWSER_OPEN_MAX) return true;
  } catch (error) {
    release();
    throw error;
  }
  release();
  return false;
}

/** Adds `count` occurrences to the group, reopened; creates it on the first one (or folds a browser one). */
export async function writeErrorGroup(given: ErrorEntry, count: number, now = new Date()): Promise<"created" | "updated" | "folded"> {
  const bump = (entry: ErrorEntry) =>
    db().errorGroup.updateMany({
      where: { fingerprint: entry.fingerprint },
      data: { source: entry.source, message: entry.message, sample: entry.sample as Prisma.InputJsonValue, lastSeen: now, resolvedAt: null, count: { increment: count } },
    });
  if ((await bump(given)).count) return "updated";
  const folded = given.source === "browser" && !given.fingerprint.endsWith(":overflow") && !(await browserRoomFor(now));
  const entry = folded ? overflowEntry(given) : given;
  if (folded && (await bump(entry)).count) return "folded";
  try {
    await db().errorGroup.create({
      data: { fingerprint: entry.fingerprint, source: entry.source, message: entry.message, sample: entry.sample as Prisma.InputJsonValue, count, firstSeen: now, lastSeen: now },
    });
    return folded ? "folded" : "created";
  } catch (error) {
    // The other app slot created it in between.
    if ((error as { code?: unknown } | null)?.code !== "P2002") throw error;
    await bump(entry);
    return folded ? "folded" : "updated";
  }
}

// -- New error alerts ----------------------------------------------------------

/**
 * Budgets an hour per process, one per source, so browser reports (public, hostile) never use up the server's.
 * The first alert past a budget is replaced by one "suppressed" line, then nothing until the hour ends.
 */
export const ALERTS_PER_HOUR: Record<ErrorSource, number> = { server: 10, bot: 10, browser: 3 };
const ALERT_COLOR = 0xe5484d;
const ADMIN_PAGE = "/fr/account/admin/errors";
const budgets = new Map<ErrorSource, { start: number; count: number }>();

export function alertBudget(source: ErrorSource, now = Date.now()): "send" | "suppressed" | "drop" {
  let budget = budgets.get(source);
  if (!budget || now - budget.start >= 3600_000) budgets.set(source, (budget = { start: now, count: 0 }));
  budget.count += 1;
  if (budget.count <= ALERTS_PER_HOUR[source]) return "send";
  return budget.count === ALERTS_PER_HOUR[source] + 1 ? "suppressed" : "drop";
}

/**
 * A message made inert for Discord: one line, no backticks, Markdown or link syntax, addresses defanged; shown
 * in inline code. Mentions are off in the payload too (`postWebhook`).
 */
export function inertText(text: string, max = 200): string {
  const flat = text
    .slice(0, max * 2)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[`*_~|>#[\]()<\\]/g, "")
    .replace(/:\/\//g, "[:]//")
    .replace(/@/g, "@\u200b")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return `\`${flat || "?"}\``;
}

/** The alert's text: never the browser's own words, which anyone can send to `/api/log`. */
export function alertEmbed(entry: ErrorEntry, kind: "send" | "suppressed"): DiscordEmbed {
  const link = `${site.url}${ADMIN_PAGE}`;
  if (kind === "suppressed") {
    return { title: `Alertes « ${entry.source} » suspendues`, description: `Trop de nouvelles erreurs : les suivantes de cette heure ne sont plus signalées.\n${link}`, color: ALERT_COLOR };
  }
  if (entry.source === "browser") return { title: "Nouvelle erreur navigateur", description: link, color: ALERT_COLOR };
  return { title: `Nouvelle erreur (${entry.source})`, description: `${inertText(entry.message)}\n${link}`, color: ALERT_COLOR };
}

/** One line to the weekly report's channel when it is set. The address is never logged; a failure is dropped. */
export async function alertNewError(entry: ErrorEntry, post: typeof postWebhook = postWebhook, now = Date.now()): Promise<void> {
  const kind = alertBudget(entry.source, now);
  if (kind === "drop") return;
  const url = await reportWebhookUrl().catch(() => null);
  if (!url) return;
  await post(url, [alertEmbed(entry, kind)]).catch(() => undefined);
}

// -- Recording -----------------------------------------------------------------

let lastFailure = 0;

/** Straight to standard output, once a minute at most: the database being down is already in the log. */
function writeFailed(): void {
  const now = Date.now();
  if (now - lastFailure < 60_000) return;
  lastFailure = now;
  console.error(JSON.stringify({ t: new Date(now).toISOString(), level: "error", message: "errors: group not recorded" }));
}

/** Keys held per source: one throttle each, so a flood of browser reports can only fold browser errors. */
export const THROTTLE_KEYS: Record<ErrorSource, number> = { server: 1_000, bot: 1_000, browser: 300 };

export function errorRecorder(write: (entry: ErrorEntry, count: number) => Promise<unknown> = recordAndAlert) {
  const throttles = Object.fromEntries(
    (Object.keys(THROTTLE_KEYS) as ErrorSource[]).map((source) => [
      source,
      createThrottle<ErrorEntry>(write, {
        failed: writeFailed,
        keysMax: THROTTLE_KEYS[source],
        overflowOf: (entry) => [`${entry.source}:overflow`, overflowEntry(entry)],
      }),
    ]),
  ) as Record<ErrorSource, ReturnType<typeof createThrottle<ErrorEntry>>>;
  return (message: string, context: Record<string, unknown>) => {
    const entry = describeError(message, context);
    throttles[entry.source](entry.fingerprint, entry);
  };
}

async function recordAndAlert(entry: ErrorEntry, count: number): Promise<void> {
  if ((await writeErrorGroup(entry, count)) === "created") void alertNewError(entry);
}

// -- Retention -----------------------------------------------------------------

/** Deletes the groups not seen for 30 days; how many. */
export async function purgeErrorGroups(now = new Date()): Promise<number> {
  const { count } = await db().errorGroup.deleteMany({ where: { lastSeen: { lt: new Date(now.getTime() - ERROR_RETENTION_DAYS * DAY_MS) } } });
  return count;
}

let started = false;

/** From instrumentation: errors recorded from now on, the old groups purged at startup then daily. Once per process. */
const PURGE_DELAY_MS = 5 * 60_000;

export function startErrorGroups(): void {
  if (started || !databaseConfigured()) return;
  started = true;
  setErrorSink(errorRecorder());
  const purge = () => void purgeErrorGroups().catch(writeFailed);
  // Not at boot: a new container is busy and the purge can wait.
  setTimeout(purge, PURGE_DELAY_MS).unref();
  setInterval(purge, DAY_MS).unref();
}

// -- Admin -----------------------------------------------------------------------

export const LIST_MAX = 200;

export interface ErrorGroupRow {
  id: number;
  source: string;
  message: string;
  sample: unknown;
  count: number;
  firstSeen: Date;
  lastSeen: Date;
  resolvedAt: Date | null;
}

export async function listErrorGroups(filter: { source: ErrorSource | "all"; status: ErrorStatus }): Promise<{ rows: ErrorGroupRow[]; total: number }> {
  const where: Prisma.ErrorGroupWhereInput = {
    ...(filter.source === "all" ? {} : { source: filter.source }),
    ...(filter.status === "open" ? { resolvedAt: null } : filter.status === "resolved" ? { resolvedAt: { not: null } } : {}),
  };
  const [rows, total] = await Promise.all([
    db().errorGroup.findMany({
      where,
      orderBy: { lastSeen: "desc" },
      take: LIST_MAX,
      select: { id: true, source: true, message: true, sample: true, count: true, firstSeen: true, lastSeen: true, resolvedAt: true },
    }),
    db().errorGroup.count({ where }),
  ]);
  return { rows, total };
}

/** False when the group is gone (purged, or a stale page). */
export async function setErrorResolved(id: number, resolved: boolean, now = new Date()): Promise<boolean> {
  const { count } = await db().errorGroup.updateMany({ where: { id }, data: { resolvedAt: resolved ? now : null } });
  return count === 1;
}
