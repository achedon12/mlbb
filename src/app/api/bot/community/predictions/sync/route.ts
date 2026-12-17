import { z } from "zod";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";
import { shownTournaments } from "@/lib/esports-live/read";
import { syncPredictions } from "@/lib/predictions/store";

/**
 * Esports predictions, one round (every minute): the matches the live
 * tracker brings are opened and their results copied; the answer lists, per
 * server with a predictions channel, what the bot has to post, close and
 * settle, and the leaderboards due (a match day's, the tournament's Oracle).
 * A bot that does not send `perGuild` (from before) gets nothing to do.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await readSigned(request, z.object({ perGuild: z.boolean().optional() }).passthrough());
  if (gate instanceof Response) return gate;
  const perGuild = gate.body.perGuild === true;
  return withDatabase("predictions sync", async () => ok(await syncPredictions(await shownTournaments(), new Date(), perGuild)));
}
