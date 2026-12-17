import { z } from "zod";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { claimRecord, completeRecord, readRecord, releaseRecord } from "@/lib/predictions/store";

/**
 * The bot's one-off records in its main server (a leaderboard posted, a
 * week's champions, the roles it created): `GET ?key=` reads one, `POST`
 * claims one before the work, marks it done (with what to remember) after,
 * or releases it when the work failed.
 */
export const dynamic = "force-dynamic";

const key = z.string().regex(/^[\w:.-]{1,120}$/);

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("claim"), key }),
  z.object({ action: z.literal("done"), key, data: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ action: z.literal("release"), key }),
]);

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const asked = key.safeParse(gate.url.searchParams.get("key") ?? "");
  if (!asked.success) return refusal(400, "invalid key");
  return withDatabase("community record", async () => ok({ record: await readRecord(asked.data) }));
}

export async function POST(request: Request) {
  const gate = await readSigned(request, body, 32 * 1024);
  if (gate instanceof Response) return gate;
  const b = gate.body;
  return withDatabase("community record", async () => {
    if (b.action === "claim") return ok({ claimed: await claimRecord(b.key, new Date()) });
    if (b.action === "done") await completeRecord(b.key, b.data, new Date());
    else await releaseRecord(b.key);
    return ok({ ok: true });
  });
}
