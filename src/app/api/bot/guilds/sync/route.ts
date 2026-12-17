import { z } from "zod";
import { guildEntry, syncGuilds } from "@/lib/bot/guild-store";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";

/** `full` marks every missing server as left, so a full sync must never be one shard's share. */
export const dynamic = "force-dynamic";

const MAX_GUILDS = 20_000;
const body = z.object({ full: z.boolean(), guilds: z.array(guildEntry).max(MAX_GUILDS) });

export async function POST(request: Request) {
  const gate = await readSigned(request, body, 2 * 1024 * 1024);
  if (gate instanceof Response) return gate;
  return withDatabase("guild sync", async () => ok(await syncGuilds(gate.body.full, gate.body.guilds)));
}
