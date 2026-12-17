import { z } from "zod";
import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { AUTO_ROLE_FAILURES } from "@/lib/bot/kinds";
import { isSnowflake } from "@/lib/bot/public";

/** Marks a server's auto-roles failing: the bot stops trying until the settings are saved again. */
export const dynamic = "force-dynamic";

/** `reason` absent (older bots): the bot. */
const body = z.object({ reason: z.enum(AUTO_ROLE_FAILURES).default("bot") }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("auto-role failure", async () => {
    const { count } = await db().guildSettings.updateMany({
      where: { guildId: id, OR: [{ NOT: { autoRoleIds: { isEmpty: true } } }, { NOT: { botAutoRoleIds: { isEmpty: true } } }] },
      data: { autoRoleFailing: true, autoRoleFailReason: gate.body.reason },
    });
    return ok({ ok: true, marked: count });
  });
}
