import { startLinkedRole } from "@/lib/linked-roles/start";
import { limitByMinute } from "@/lib/push-server";

/**
 * "Join the Discord with my roles": the linked role consent plus
 * `guilds.join`. The callback is the linked role one (no other redirect URI
 * to register): the bot adds the member to the official server, then the
 * values are pushed as usual.
 */
export const dynamic = "force-dynamic";

const allowed = limitByMinute(20);

export function GET(request: Request) {
  return startLinkedRole(request, allowed, true);
}
