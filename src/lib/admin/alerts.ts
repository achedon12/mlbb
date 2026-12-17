import type { BotStats } from "@/lib/bot/client";
import type { AdminStats } from "@/lib/bot/stats";
import { needsCatchUp, type BackupFile, type BackupStatus } from "@/lib/db-backup";

/**
 * What an admin should look at, worked out from figures the panels already
 * have. Pure. Nothing is said about what could not be read, except the bot
 * itself not answering.
 */
export interface Alert {
  id: "botDown" | "shards" | "errorRate" | "failingSettings" | "failedDeliveries" | "backupFailed" | "backupOld";
  tone: "bad" | "warning";
  count?: number;
  href: string;
}

/** Below this many commands, one failure is already a large share. */
const ERROR_RATE_MIN_COMMANDS = 20;
const ERROR_RATE = 0.05;

export function botAlerts({
  health,
  stats,
  backups,
  now,
}: {
  health: BotStats | null;
  stats: AdminStats | null;
  /** Null when the folder could not be read. */
  backups: { files: BackupFile[]; status: BackupStatus | null } | null;
  now: Date;
}): Alert[] {
  const alerts: Alert[] = [];
  const base = "/bot/admin";
  if (!health) alerts.push({ id: "botDown", tone: "bad", href: `${base}/system` });
  const notReady = health?.shards.filter((s) => s.status !== "ready").length ?? 0;
  if (notReady) alerts.push({ id: "shards", tone: "warning", count: notReady, href: `${base}/system` });
  if (backups?.status && !backups.status.ok) alerts.push({ id: "backupFailed", tone: "bad", href: `${base}/system` });
  else if (backups && needsCatchUp(backups.files[0], now)) alerts.push({ id: "backupOld", tone: "warning", href: `${base}/system` });
  if (stats) {
    if (stats.commands.total >= ERROR_RATE_MIN_COMMANDS && stats.commands.errorRate >= ERROR_RATE) {
      alerts.push({ id: "errorRate", tone: "warning", count: stats.commands.errors, href: `${base}/commands?window=${stats.window}` });
    }
    if (stats.announcements.failed) {
      alerts.push({ id: "failedDeliveries", tone: "warning", count: stats.announcements.failed, href: `${base}/announcements?window=${stats.window}` });
    }
    if (stats.servers.failing) {
      alerts.push({ id: "failingSettings", tone: "warning", count: stats.servers.failing, href: `${base}/servers?state=failing` });
    }
  }
  return alerts;
}
