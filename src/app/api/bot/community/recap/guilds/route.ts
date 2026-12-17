import { db } from "@/lib/db";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";

/** The servers with a weekly recap channel (and the bot still in them), for the bot's Sunday round. */
export const dynamic = "force-dynamic";

/** More than the bot will ever be in with a recap on; a cap, not a page. */
const MAX_GUILDS = 5_000;

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  return withDatabase("weekly recap servers", async () => {
    const rows = await db().guildSettings.findMany({
      where: { weeklyRecapChannelId: { not: null }, guild: { leftAt: null } },
      select: { guildId: true, weeklyRecapChannelId: true },
      orderBy: { guildId: "asc" },
      take: MAX_GUILDS,
    });
    return ok({ guilds: rows.map((r) => ({ guildId: r.guildId, channelId: r.weeklyRecapChannelId })) });
  });
}
