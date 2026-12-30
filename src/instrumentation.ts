/**
 * Runs once per server startup (Node runtime only): announces the latest patch (a data sync always
 * redeploys), and starts the bot chores, backups, live esports refresh, weekly report, log retention and the
 * recorded errors.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startLogRetention } = await import("@/lib/log");
  startLogRetention();
  if (process.env.BOT_API_SECRET && process.env.DATABASE_URL) {
    const { startBotChores } = await import("@/lib/bot/startup");
    startBotChores();
  }
  // Errors kept for the admin's Errors page, 30 days.
  if (process.env.DATABASE_URL) {
    const { startErrorGroups } = await import("@/lib/admin/errors-server");
    startErrorGroups();
  }
  // Unless ESPORTS_LIVE=off.
  if (process.env.DATABASE_URL) {
    const { startEsportsLive } = await import("@/lib/esports-live/runner");
    startEsportsLive();
  }
  // Needs the bot's session secret, which seals the webhook address.
  if (process.env.DATABASE_URL && process.env.BOT_SESSION_SECRET) {
    const { startWeeklyReport } = await import("@/lib/admin/weekly-report-server");
    void startWeeklyReport().catch(() => undefined);
  }
  if (process.env.DATABASE_URL && (process.env.NODE_ENV === "production" || process.env.BACKUP_DIR)) {
    const { startBackups } = await import("@/lib/db-backup");
    void startBackups().catch(() => undefined);
  }
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return;

  const [{ notifyOnStartup }, { recentPatches }, { startReminderClock }] = await Promise.all([
    import("@/lib/push-server"),
    import("@/lib/patch-tracking"),
    import("@/lib/reminder-server"),
  ]);
  // Not awaited: the send never throws.
  void notifyOnStartup(recentPatches[0]);
  startReminderClock();
}
