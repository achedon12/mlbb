import { z } from "zod";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";
import { snowflake } from "@/lib/bot/settings";
import { vote } from "@/lib/predictions/store";

/**
 * A member's prediction for a match: the team and, optionally, the exact
 * series score. Changeable until the match starts; refused after (`locked`).
 */
export const dynamic = "force-dynamic";

const body = z.object({
  id: z.number().int().positive(),
  discordUserId: snowflake,
  discordUserName: z.string().min(1).max(64),
  pick: z.union([z.literal(1), z.literal(2)]),
  scoreA: z.number().int().min(0).max(4).nullable().default(null),
  scoreB: z.number().int().min(0).max(4).nullable().default(null),
});

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const { id, discordUserId, discordUserName, ...choice } = gate.body;
  return withDatabase("predictions vote", async () => ok(await vote(id, { discordUserId, discordUserName }, choice, new Date())));
}
