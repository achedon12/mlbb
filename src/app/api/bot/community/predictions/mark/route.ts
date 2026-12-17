import { z } from "zod";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { snowflake } from "@/lib/bot/settings";
import { markMatch } from "@/lib/predictions/store";

/** The bot posted, closed or settled a match's message in its main server. */
export const dynamic = "force-dynamic";

const body = z.object({
  id: z.number().int().positive(),
  posted: z.object({ channelId: snowflake, messageId: snowflake }).optional(),
  locked: z.boolean().optional(),
  resolved: z.boolean().optional(),
});

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const { id, ...change } = gate.body;
  return withDatabase("predictions mark", async () => ((await markMatch(id, change, new Date())) ? ok({ ok: true }) : refusal(404, "unknown match")));
}
