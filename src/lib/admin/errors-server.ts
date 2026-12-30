import type { Prisma } from "@/generated/prisma/client";
import { databaseConfigured, db } from "@/lib/db";
import { setErrorSink } from "@/lib/log";
import { site } from "@/lib/site";
import { createThrottle, describeError, ERROR_RETENTION_DAYS, type ErrorEntry, type ErrorSource, type ErrorStatus } from "./errors";
import { postWebhook, reportWebhookUrl } from "./weekly-report-server";

/**
 * The errors kept in the database for the admin's Errors page. Best effort all along: a write that fails is
 * dropped with one line on standard output, never through `log()` (which would record it again).
 */

const DAY_MS = 24 * 3600 * 1000;

/** Adds `count` occurrences to the group, reopened; creates it on the first one. */
export async function writeErrorGroup(entry: ErrorEntry, count: number, now = new Date()): Promise<"created" | "updated"> {
  const seen = { source: entry.source, message: entry.message, sample: entry.sample as Prisma.InputJsonValue, lastSeen: now, resolvedAt: null };
  const bump = () => db().errorGroup.updateMany({ where: { fingerprint: entry.fingerprint }, data: { ...seen, count: { increment: count } } });
  if ((await bump()).count) return "updated";
  try {
    await db().errorGroup.create({ data: { fingerprint: entry.fingerprint, ...seen, count, firstSeen: now } });
    return "created";
  } catch (error) {
    // The other app slot created it in between.
    if ((error as { code?: unknown } | null)?.code !== "P2002") throw error;
    await bump();
    return "updated";
  }
}

// -- New error alerts ----------------------------------------------------------

export const ALERTS_PER_HOUR = 10;
const ALERT_COLOR = 0xe5484d;
const alerts = { start: 0, count: 0 };

/** At most ten an hour per process, so a broken release does not flood the channel. */
export function alertAllowed(now = Date.now()): boolean {
  if (now - alerts.start >= 3600_000) Object.assign(alerts, { start: now, count: 0 });
  if (alerts.count >= ALERTS_PER_HOUR) return false;
  alerts.count += 1;
  return true;
}

/** One line to the weekly report's channel when it is set. The address is never logged; a failure is dropped. */
export async function alertNewError(entry: ErrorEntry, post: typeof postWebhook = postWebhook): Promise<void> {
  if (!alertAllowed()) return;
  const url = await reportWebhookUrl().catch(() => null);
  if (!url) return;
  await post(url, [
    {
      title: `Nouvelle erreur (${entry.source})`,
      description: `${entry.message.slice(0, 300)}\n${site.url}/fr/account/admin/errors`,
      color: ALERT_COLOR,
    },
  ]).catch(() => undefined);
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

export function errorRecorder(write: (entry: ErrorEntry, count: number) => Promise<unknown> = recordAndAlert) {
  const throttled = createThrottle<ErrorEntry>(write, { failed: writeFailed });
  return (message: string, context: Record<string, unknown>) => {
    const entry = describeError(message, context);
    throttled(entry.fingerprint, entry);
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
export function startErrorGroups(): void {
  if (started || !databaseConfigured()) return;
  started = true;
  setErrorSink(errorRecorder());
  const purge = () => void purgeErrorGroups().catch(writeFailed);
  purge();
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
