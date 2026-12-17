import { z } from "zod";
import { db } from "@/lib/db";
import { BotUnavailable, testPost } from "@/lib/bot/client";
import { answer, authorizeGuild, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import { logError } from "@/lib/log";
import { GREETING_KINDS, greetingText, snowflake } from "@/lib/bot/settings";
import { limitByMinute } from "@/lib/push-server";

/** The bot posts a sample in a channel it reported, if this user manages the server. Rate limited. */
export const dynamic = "force-dynamic";

// `locale` is ignored: sent by dashboards opened before the bot went single-language.
const target = { channelId: snowflake, locale: z.string().max(10).optional() };
const body = z.union([
  z.object(target).strict(),
  z.object({ ...target, kind: z.enum(GREETING_KINDS), message: greetingText }).strict(),
]);
const AVATAR = /^(a_)?[0-9a-f]{32}$/;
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
    let greeting: Parameters<typeof testPost>[3];
    if ("kind" in gate.body) {
      const guild = await db().guild.findUnique({ where: { id }, select: { name: true, memberCount: true, leftAt: true } });
      if (!guild || guild.leftAt) return refused(404, "unknown server");
      const { id: userId, name, avatar } = gate.user;
      greeting = {
        kind: gate.body.kind,
        message: gate.body.message,
        member: { id: userId, username: name, avatar: avatar && AVATAR.test(avatar) ? avatar : null },
        guildName: guild.name,
        memberCount: guild.memberCount,
      };
    }
    const result = await testPost(gate.config, id, gate.body.channelId, greeting);
    return answer({ ok: result.ok });
  } catch (error) {
    if (error instanceof BotUnavailable) return refused(503, "bot unavailable");
    await logError("discord dashboard: test post failed", error, { guild: id });
    return refused(503, "unavailable");
  }
}
