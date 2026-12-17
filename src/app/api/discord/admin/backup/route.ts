import { isSuperAdmin } from "@/lib/bot/config";
import { answer, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import { runBackup } from "@/lib/db-backup";
import { log } from "@/lib/log";

/** Same gate as the flush: Origin, Sec-Fetch-Site, session, rate limit, then the admin list. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await guardDashboard(request, null);
  if (gate instanceof Response) return gate;
  if (!isSuperAdmin(gate.config, gate.user.id)) return refused(404, "not found");
  await log("info", "database backup asked by an admin", { admin: gate.user.id });
  const result = await runBackup({ trigger: "admin" });
  if (result.ok) return answer({ ok: true, file: result.file, removed: result.removed });
  if (result.error === "already_running") return refused(409, "already running");
  return refused(500, "backup failed");
}
