import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { supportInput, supportView, supportWrite } from "@/lib/bot/support";

/**
 * The official server's support settings (tickets' category, staff role and
 * log channel; patch discussion threads), read and written by the bot alone:
 * its `/staff` command is the only editor, registered in that server only.
 * Unknown server: 404.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const SELECT = {
  ticketCategoryId: true,
  ticketStaffRoleId: true,
  ticketLogChannelId: true,
  ticketDmTranscript: true,
  patchThreadChannelId: true,
  patchThreadsOff: true,
  patchThreadVersion: true,
} as const;

export async function GET(request: Request, { params }: Params) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("support read", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { settings: { select: SELECT } } });
    if (!guild) return refusal(404, "unknown server");
    return ok(supportView(guild.settings));
  });
}

export async function POST(request: Request, { params }: Params) {
  const gate = await readSigned(request, supportInput);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("support write", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    const write = supportWrite(gate.body);
    const saved = await db().guildSettings.upsert({
      where: { guildId: id },
      create: { guildId: id, ...write },
      update: write,
      select: SELECT,
    });
    return ok(supportView(saved));
  });
}
