import { startLinkedRole } from "@/lib/linked-roles/start";
import { limitByMinute } from "@/lib/push-server";

/** The app's "Linked Roles Verification URL" in the Discord Developer Portal. */
export const dynamic = "force-dynamic";

const allowed = limitByMinute(20);

export function GET(request: Request) {
  return startLinkedRole(request, allowed, false);
}
