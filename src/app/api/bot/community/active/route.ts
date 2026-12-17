import { db } from "@/lib/db";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";

/**
 * The servers with open `/lfg` posts or tickets not deleted, for the bot
 * after a restart: each shard then reads back those of its own servers.
 */
export const dynamic = "force-dynamic";

const MAX_GUILDS = 5_000;

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  return withDatabase("community active servers", async () => {
    const [lfg, tickets] = await Promise.all([
      db().lfgPost.findMany({ where: { guild: { leftAt: null } }, distinct: ["guildId"], select: { guildId: true }, take: MAX_GUILDS }),
      db().supportTicket.findMany({ where: { status: { not: "deleted" }, guild: { leftAt: null } }, distinct: ["guildId"], select: { guildId: true }, take: MAX_GUILDS }),
    ]);
    return ok({ lfg: lfg.map((r) => r.guildId), tickets: tickets.map((r) => r.guildId) });
  });
}
