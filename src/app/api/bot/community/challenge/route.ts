import { z } from "zod";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { guildOrOfficial } from "@/lib/bot/official";
import { snowflake } from "@/lib/bot/settings";
import { addEntries, challengeState, claimWeek, markWeekClosed, markWeekOpened, releaseWeek } from "@/lib/community-events/store";

/**
 * A server's weekly challenge, for the bot (no `guildId`: a bot from
 * before, speaking for the official server): the week's state
 * (with the challenges of the previous weeks, the role and its holder, the
 * entries), claim before posting, opened, new entries, closed with the
 * votes and the winner, release on failure.
 */
export const dynamic = "force-dynamic";

const week = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => new Date(`${v}T00:00:00Z`).getUTCDay() === 1, "a Monday");
const entry = z.object({
  discordUserId: snowflake,
  discordUserName: z.string().min(1).max(64),
  messageId: snowflake,
  postedAt: z.iso.datetime({ offset: true }),
});

const guildId = snowflake.optional();

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("state"), week, guildId }),
  z.object({ action: z.literal("claim"), week, guildId, step: z.enum(["open", "close"]) }),
  z.object({ action: z.literal("release"), week, guildId }),
  z.object({
    action: z.literal("opened"),
    week,
    guildId,
    challengeId: z.string().regex(/^\w{1,40}$/),
    channelId: snowflake,
    messageId: snowflake,
    threadId: snowflake.nullable(),
  }),
  z.object({ action: z.literal("entries"), week, guildId, entries: z.array(entry).max(2_000), lastMessageId: snowflake.nullable() }),
  z.object({
    action: z.literal("closed"),
    week,
    guildId,
    votes: z.array(z.object({ messageId: snowflake, votes: z.number().int().min(0) })).max(2_000),
    winner: z.object({ discordUserId: snowflake, messageId: snowflake, votes: z.number().int().min(0) }).nullable(),
    roleId: snowflake.nullable(),
    holderId: snowflake.nullable(),
  }),
]);

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const b = gate.body;
  const now = new Date();
  const guild = guildOrOfficial(b.guildId);
  return withDatabase(`weekly challenge ${b.action}`, async () => {
    switch (b.action) {
      case "state":
        return ok(await challengeState(b.week, guild));
      case "claim":
        return ok({ claimed: await claimWeek(b.week, b.step, now, guild) });
      case "release":
        await releaseWeek(b.week, guild);
        return ok({ ok: true });
      case "opened":
        await markWeekOpened(b.week, guild, { challengeId: b.challengeId, channelId: b.channelId, messageId: b.messageId, threadId: b.threadId }, now);
        return ok({ ok: true });
      case "entries":
        return ok({ accepted: await addEntries(b.week, guild, b.entries, b.lastMessageId) });
      case "closed":
        await markWeekClosed(b.week, guild, { votes: b.votes, winner: b.winner, roleId: b.roleId, holderId: b.holderId }, now);
        return ok({ ok: true });
    }
    return refusal(400, "invalid request");
  });
}
