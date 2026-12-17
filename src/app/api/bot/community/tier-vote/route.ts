import { z } from "zod";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";
import { guildOrOfficial } from "@/lib/bot/official";
import { snowflake } from "@/lib/bot/settings";
import { LANES_VOTE, MAX_PICKS } from "@/lib/community-events/tier-vote";
import { claimMonth, computeResults, markClosed, markOpened, monthState, picksOf, releaseMonth, saveVote } from "@/lib/community-events/store";

/**
 * The monthly community tier list vote, for the bot: a member's picks for a
 * lane (read, saved; one set per member, whatever server they vote from),
 * and a server's posts for the month (state, claim before posting, opened,
 * results, closed, release on failure). No `guildId`: a bot from before,
 * speaking for the official server.
 */
export const dynamic = "force-dynamic";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const lane = z.enum(LANES_VOTE as [string, ...string[]]).transform((v) => v as (typeof LANES_VOTE)[number]);
const slug = z.string().regex(/^[a-z0-9-]{1,40}$/);
const guildId = snowflake.optional();

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("picks"), month, discordUserId: snowflake, lane }),
  z.object({
    action: z.literal("vote"),
    month,
    discordUserId: snowflake,
    discordUserName: z.string().min(1).max(64),
    lane,
    heroes: z.array(slug).max(MAX_PICKS),
  }),
  z.object({ action: z.literal("state"), month, guildId }),
  z.object({ action: z.literal("claim"), month, step: z.enum(["open", "close"]), guildId }),
  z.object({ action: z.literal("release"), month, guildId }),
  z.object({ action: z.literal("opened"), month, channelId: snowflake, messageId: snowflake, guildId }),
  z.object({ action: z.literal("results"), month }),
  z.object({ action: z.literal("closed"), month, messageId: snowflake.nullable(), guildId }),
]);

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const b = gate.body;
  const now = new Date();
  return withDatabase(`tier vote ${b.action}`, async () => {
    switch (b.action) {
      case "picks":
        return ok(await picksOf(b.month, b.discordUserId, b.lane, now));
      case "vote":
        return ok(await saveVote(b.month, { discordUserId: b.discordUserId, discordUserName: b.discordUserName }, b.lane, b.heroes, now));
      case "state":
        return ok({ state: await monthState(b.month, guildOrOfficial(b.guildId)) });
      case "claim":
        return ok({ claimed: await claimMonth(b.month, b.step, now, guildOrOfficial(b.guildId)) });
      case "release":
        await releaseMonth(b.month, guildOrOfficial(b.guildId));
        return ok({ ok: true });
      case "opened":
        await markOpened(b.month, guildOrOfficial(b.guildId), b.channelId, b.messageId, now);
        return ok({ ok: true });
      case "results":
        return ok(await computeResults(b.month, now));
      case "closed":
        await markClosed(b.month, guildOrOfficial(b.guildId), b.messageId, now);
        return ok({ ok: true });
    }
  });
}
