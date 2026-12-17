import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { MAX_ACTIVE_TICKETS, ticketRow, ticketSaveInput, ticketView } from "@/lib/bot/support";

/**
 * Support tickets of the official server. GET: every one not deleted, for
 * the bot after a restart (it goes on with the open ones and deletes the
 * channels of the closed ones once due). POST `{ ticket }`: saved as it now
 * stands, keyed by its channel. A second ticket of the same member and
 * category while one is still there is refused (409), as is a channel id
 * that belongs to another server's ticket.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("tickets list", async () => {
    const rows = await db().supportTicket.findMany({
      where: { guildId: id, status: { not: "deleted" }, guild: { leftAt: null } },
      orderBy: { createdAt: "asc" },
      take: MAX_ACTIVE_TICKETS,
    });
    return ok({ tickets: rows.flatMap((row) => ticketView(row) ?? []) });
  });
}

export async function POST(request: Request, { params }: Params) {
  const gate = await readSigned(request, ticketSaveInput);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  const { ticket } = gate.body;
  return withDatabase("ticket save", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    const exists = await db().supportTicket.findUnique({ where: { channelId: ticket.channelId }, select: { guildId: true } });
    if (exists && exists.guildId !== id) return refusal(409, "another server's ticket");
    if (!exists) {
      if (ticket.status === "deleted") return ok({ ok: true });
      const twin = await db().supportTicket.findFirst({
        where: { guildId: id, userId: ticket.userId, category: ticket.category, status: { not: "deleted" } },
        select: { channelId: true },
      });
      if (twin) return refusal(409, "already open");
      if ((await db().supportTicket.count({ where: { guildId: id, status: { not: "deleted" } } })) >= MAX_ACTIVE_TICKETS) {
        return refusal(409, "too many tickets");
      }
    }
    const row = ticketRow(id, ticket);
    await db().supportTicket.upsert({ where: { channelId: ticket.channelId }, create: { channelId: ticket.channelId, ...row }, update: row });
    return ok({ ok: true });
  });
}
