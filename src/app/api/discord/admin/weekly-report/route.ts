import { z } from "zod";
import { parseWebhookUrl } from "@/lib/admin/weekly-report";
import { clearReportWebhook, readReportSettings, runWeeklyReport, saveReportSettings, testWebhook } from "@/lib/admin/weekly-report-server";
import { isSuperAdmin } from "@/lib/bot/config";
import { answer, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import { log, logError } from "@/lib/log";

/** Same gate as the backup: Origin, Sec-Fetch-Site, session, rate limit, then the admin list. The address never comes back. */
export const dynamic = "force-dynamic";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), url: z.string().max(300).optional(), enabled: z.boolean() }),
  z.object({ action: z.literal("clear") }),
  z.object({ action: z.literal("test") }),
  z.object({ action: z.literal("send") }),
]);

export async function POST(request: Request) {
  const gate = await guardDashboard(request, body);
  if (gate instanceof Response) return gate;
  if (!isSuperAdmin(gate.config, gate.user.id)) return refused(404, "not found");
  const { body: asked } = gate;
  try {
    if (asked.action === "save") {
      const typed = asked.url?.trim();
      const url = typed ? parseWebhookUrl(typed) : undefined;
      if (url === null) return refused(400, "invalid webhook");
      if (!url && asked.enabled && !(await readReportSettings()).configured) return refused(400, "no webhook");
      if (!(await saveReportSettings({ url, enabled: asked.enabled }))) return refused(503, "not configured");
      await log("info", "weekly report settings saved by an admin", { admin: gate.user.id, enabled: asked.enabled, webhookChanged: Boolean(url) });
      return answer({ ok: true });
    }
    if (asked.action === "clear") {
      await clearReportWebhook();
      await log("info", "weekly report webhook removed by an admin", { admin: gate.user.id });
      return answer({ ok: true });
    }
    if (asked.action === "test") {
      const result = await testWebhook();
      if (result === "ok") return answer({ ok: true });
      return refused(result === "unconfigured" ? 400 : 502, result === "unconfigured" ? "no webhook" : "webhook failed");
    }
    await log("info", "weekly report asked by an admin", { admin: gate.user.id });
    const result = await runWeeklyReport("admin");
    if (result.ok) return answer({ ok: true, week: result.week });
    if (result.error === "unconfigured") return refused(400, "no webhook");
    if (result.error === "busy") return refused(409, "already running");
    return refused(502, result.error);
  } catch (error) {
    await logError("weekly report: admin action failed", error, { action: asked.action });
    return refused(503, "storage unavailable");
  }
}
