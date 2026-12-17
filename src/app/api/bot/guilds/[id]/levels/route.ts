import { z } from "zod";
import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { snowflake } from "@/lib/bot/settings";
import { levelRoles, rememberLevelRoles } from "@/lib/community-levels/store";

/**
 * A server's levels settings, written by the bot: its `/levels setup`
 * command (on/off, level-up channel, streak reminders) and the level roles
 * it created or adopted, kept by id. Only the fields sent change. The
 * dashboard saves the same columns through the settings.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const input = z
  .object({
    on: z.boolean().optional(),
    channelId: snowflake.nullable().optional(),
    streakReminders: z.boolean().optional(),
    roles: z.record(z.string(), snowflake).optional(),
  })
  .strict();

const SELECT = { levelsOn: true, levelUpChannelId: true, streakRemindersOn: true, levelRoles: true } as const;

type Row = { levelsOn: boolean; levelUpChannelId: string | null; streakRemindersOn: boolean; levelRoles: unknown };
const view = (row: Row | null) => ({
  on: row?.levelsOn ?? false,
  channelId: row?.levelUpChannelId ?? null,
  streakReminders: row?.streakRemindersOn ?? false,
  roles: levelRoles(row?.levelRoles),
});

export async function GET(request: Request, { params }: Params) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("levels settings read", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { settings: { select: SELECT } } });
    if (!guild) return refusal(404, "unknown server");
    return ok(view(guild.settings));
  });
}

export async function POST(request: Request, { params }: Params) {
  const gate = await readSigned(request, input);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  const b = gate.body;
  return withDatabase("levels settings write", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    if (b.roles) await rememberLevelRoles(id, b.roles);
    const write = {
      ...(b.on !== undefined ? { levelsOn: b.on } : {}),
      ...(b.channelId !== undefined ? { levelUpChannelId: b.channelId } : {}),
      ...(b.streakReminders !== undefined ? { streakRemindersOn: b.streakReminders } : {}),
    };
    const saved = await db().guildSettings.upsert({ where: { guildId: id }, create: { guildId: id, ...write }, update: write, select: SELECT });
    return ok(view(saved));
  });
}
