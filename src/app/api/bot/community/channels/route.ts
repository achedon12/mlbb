import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { EVENT_CHANNEL_FIELDS, type EventChannelField } from "@/lib/bot/community";

/**
 * The servers with a channel for one community event (`?feature=` the
 * column: `weeklyChampionsChannelId`, `tierVoteChannelId`...), the bot
 * still in them, for the bot's rounds.
 */
export const dynamic = "force-dynamic";

/** A cap, not a page. */
const MAX_GUILDS = 5_000;

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const feature = gate.url.searchParams.get("feature") ?? "";
  if (!(EVENT_CHANNEL_FIELDS as readonly string[]).includes(feature)) return refusal(400, "unknown feature");
  const field = feature as EventChannelField;
  return withDatabase("community event servers", async () => {
    const rows = await db().guildSettings.findMany({
      where: { [field]: { not: null }, guild: { leftAt: null } },
      select: { guildId: true, [field]: true },
      orderBy: { guildId: "asc" },
      take: MAX_GUILDS,
    });
    return ok({ guilds: rows.map((r) => ({ guildId: r.guildId, channelId: (r as Record<string, unknown>)[field] as string })) });
  });
}
