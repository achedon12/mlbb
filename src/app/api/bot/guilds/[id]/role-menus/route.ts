import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { botRoleMenu } from "@/lib/bot/role-menus";

/** The bot gives nothing outside these menus. */
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("role menus read", async () => {
    const menus = await db().roleMenu.findMany({ where: { guildId: id, guild: { leftAt: null } }, orderBy: { id: "asc" } });
    return ok({ menus: menus.map(botRoleMenu) });
  });
}
