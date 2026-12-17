import { startLinkedRole } from "@/lib/linked-roles/start";
import { limitByMinute } from "@/lib/push-server";

/**
 * The app's "Linked Roles Verification URL" (Discord Developer Portal →
 * General Information): Discord opens it when a member picks one of the
 * app's linked roles in a server. Consent for `identify` and
 * `role_connections.write` (`startLinkedRole`).
 */
export const dynamic = "force-dynamic";

const allowed = limitByMinute(20);

export function GET(request: Request) {
  return startLinkedRole(request, allowed, false);
}
