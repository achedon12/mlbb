import { z } from "zod";
import { setErrorResolved } from "@/lib/admin/errors-server";
import { isSuperAdmin } from "@/lib/bot/config";
import { answer, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import { log, logError } from "@/lib/log";

/** Same gate as the weekly report: Origin, Sec-Fetch-Site, session, rate limit, then the admin list. */
export const dynamic = "force-dynamic";

const body = z.object({ action: z.enum(["resolve", "reopen"]), id: z.number().int().positive().max(2_147_483_647) });

export async function POST(request: Request) {
  const gate = await guardDashboard(request, body);
  if (gate instanceof Response) return gate;
  if (!isSuperAdmin(gate.config, gate.user.id)) return refused(404, "not found");
  const { action, id } = gate.body;
  try {
    if (!(await setErrorResolved(id, action === "resolve"))) return refused(404, "no such error");
    await log("info", `error group ${action === "resolve" ? "resolved" : "reopened"} by an admin`, { admin: gate.user.id, id });
    return answer({ ok: true });
  } catch (error) {
    await logError("errors: admin action failed", error, { action });
    return refused(503, "storage unavailable");
  }
}
