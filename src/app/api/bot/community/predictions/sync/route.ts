import { z } from "zod";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";
import { shownTournaments } from "@/lib/esports-live/read";
import { syncPredictions } from "@/lib/predictions/store";

/** One predictions round (every minute). An older bot without `perGuild` gets nothing to do. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await readSigned(request, z.object({ perGuild: z.boolean().optional() }).passthrough());
  if (gate instanceof Response) return gate;
  const perGuild = gate.body.perGuild === true;
  return withDatabase("predictions sync", async () => ok(await syncPredictions(await shownTournaments(), new Date(), perGuild)));
}
