import { z } from "zod";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { snowflake } from "@/lib/bot/settings";
import { MILESTONES } from "@/lib/community-levels/logic";
import { levelBoard, levelDone, levelRelease, levelSync, memberActivity } from "@/lib/community-levels/store";

/**
 * Activity levels, for the bot. GET `?user=`: a member's level, XP and
 * streak (`/profile`); GET `?guild=&user=`: a server's leaderboard
 * (`/levels`). POST `sync`: the servers with levels on and the level-ups to
 * handle, each claimed; `done` / `release` after.
 */
export const dynamic = "force-dynamic";

const milestone = z.number().int().refine((m) => (MILESTONES as readonly number[]).includes(m));

const body = z.discriminatedUnion("action", [
  // `home`: sent by a bot from before, ignored.
  z.object({ action: z.literal("sync"), home: snowflake.nullable().optional() }),
  z.object({ action: z.literal("done"), guildId: snowflake, user: snowflake, milestone }),
  z.object({ action: z.literal("release"), guildId: snowflake, user: snowflake }),
]);

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const q = gate.url.searchParams;
  const user = q.get("user") ?? "";
  const guild = q.get("guild");
  if (!isSnowflake(user) || (guild !== null && !isSnowflake(guild))) return refusal(400, "invalid user or server");
  if (guild) return withDatabase("levels board", async () => ok(await levelBoard(guild, user)));
  return withDatabase("member level", async () => ok(await memberActivity(user, new Date())));
}

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const b = gate.body;
  return withDatabase("levels", async () => {
    if (b.action === "sync") return ok(await levelSync(new Date()));
    if (b.action === "done") await levelDone(b.guildId, b.user, b.milestone, new Date());
    else await levelRelease(b.guildId, b.user);
    return ok({ ok: true });
  });
}
