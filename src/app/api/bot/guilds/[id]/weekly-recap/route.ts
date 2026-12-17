import { z } from "zod";
import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { snowflake } from "@/lib/bot/settings";

/** Written by `/recap` (Manage Server, checked by the bot); null turns it off. */
export const dynamic = "force-dynamic";

const body = z.object({ channelId: snowflake.nullable() }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("weekly recap write", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    const write = { weeklyRecapChannelId: gate.body.channelId };
    const saved = await db().guildSettings.upsert({
      where: { guildId: id },
      create: { guildId: id, ...write },
      update: write,
      select: { weeklyRecapChannelId: true },
    });
    return ok({ channelId: saved.weeklyRecapChannelId });
  });
}
