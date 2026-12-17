import { z } from "zod";
import { BotUnavailable, PANEL_KINDS, postPanel } from "@/lib/bot/client";
import { answer, authorizeGuild, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import { snowflake } from "@/lib/bot/settings";
import { logError } from "@/lib/log";
import { limitByMinute } from "@/lib/push-server";

/**
 * "Post the panel" buttons: the bot posts the ticket panel or the welcome
 * role pickers in the chosen channel, if this user may manage the server
 * and the channel is one the bot reported. A few per minute per user.
 */
export const dynamic = "force-dynamic";

const body = z.object({ kind: z.enum(PANEL_KINDS), channelId: snowflake, categories: z.boolean().default(true) }).strict();
const perUser = limitByMinute(5);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await guardDashboard(request, body);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!perUser(gate.user.id)) return refused(429, "too many requests");
  try {
    const lists = await authorizeGuild(gate.config, id, gate.user.id);
    if (lists instanceof Response) return lists;
    if (!lists.channels.some((c) => c.id === gate.body.channelId)) return refused(400, "unknown channel");
    const result = await postPanel(gate.config, id, gate.body.kind, gate.body.channelId, gate.body.categories);
    return answer({ ok: result.ok });
  } catch (error) {
    if (error instanceof BotUnavailable) return refused(503, "bot unavailable");
    await logError("discord dashboard: panel post failed", error, { guild: id });
    return refused(503, "unavailable");
  }
}
