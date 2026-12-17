import { startLinkedRole } from "@/lib/linked-roles/start";
import { limitByMinute } from "@/lib/push-server";

/** Linked role consent plus `guilds.join`, reusing the linked role callback (no other redirect URI to register). */
export const dynamic = "force-dynamic";

const allowed = limitByMinute(20);

export function GET(request: Request) {
  return startLinkedRole(request, allowed, true);
}
