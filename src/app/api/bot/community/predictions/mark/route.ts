import { z } from "zod";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { snowflake } from "@/lib/bot/settings";
import { claimPost, markMatch, releasePost } from "@/lib/predictions/store";

/**
 * The bot's posts of a match in a server: `claim` before posting (a lease),
 * `release` when it failed, else posted, closed or settled. No `guildId`: a
 * bot from before, speaking for the official server.
 */
export const dynamic = "force-dynamic";

const body = z.object({
  id: z.number().int().positive(),
  guildId: snowflake.optional(),
  claim: z.boolean().optional(),
  release: z.boolean().optional(),
  posted: z.object({ channelId: snowflake, messageId: snowflake }).optional(),
  locked: z.boolean().optional(),
  resolved: z.boolean().optional(),
});

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const { id, guildId, claim, release, ...change } = gate.body;
  const now = new Date();
  return withDatabase("predictions mark", async () => {
    if (claim || release) {
      if (!guildId) return refusal(400, "server required");
      if (release) {
        await releasePost(id, guildId);
        return ok({ ok: true });
      }
      return ok({ claimed: await claimPost(id, guildId, now) });
    }
    return (await markMatch(id, change, now, guildId)) ? ok({ ok: true }) : refusal(404, "unknown match");
  });
}
