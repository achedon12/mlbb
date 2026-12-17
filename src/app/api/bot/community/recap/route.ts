import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { mostPickedHero, recapKey, recapLeaders, recapPredictors, recordedMembers } from "@/lib/bot/recap";
import { heroesBySlug } from "@/lib/data-client";
import { trendsOf } from "@/lib/evolution";
import type { Side } from "@/lib/predictions/logic";
import { isValidDay, shiftDay } from "@/lib/quiz";

/**
 * A server's week, for the bot's Sunday recap: `?guild=&week=YYYY-MM-DD`
 * (its Monday) `&from=&to=` (the week in Paris, epoch ms). Per server: the
 * daily games podium, `/lfg` posts, tickets closed, last week's member
 * count, its weekly challenge winner. For everyone: the best predictors,
 * the most picked hero in ranked.
 */
export const dynamic = "force-dynamic";

const WEEK_MS = 8 * 86_400_000;

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const q = gate.url.searchParams;
  const guild = q.get("guild") ?? "";
  const week = q.get("week") ?? "";
  const from = Number(q.get("from"));
  const to = Number(q.get("to"));
  if (!isSnowflake(guild) || !isValidDay(week) || new Date(`${week}T00:00:00Z`).getUTCDay() !== 1) return refusal(400, "invalid server or week");
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from >= to || to - from > WEEK_MS) return refusal(400, "invalid range");
  const range = { gte: new Date(from), lt: new Date(to) };

  return withDatabase("weekly recap", async () => {
    const [results, predictions, challenge, lfg, tickets, before] = await Promise.all([
      db().dailyResult.findMany({
        where: { guildId: guild, day: { gte: week, lte: shiftDay(week, 6) } },
        select: { discordUserId: true, discordUserName: true, day: true, game: true, score: true },
      }),
      db().prediction.findMany({
        where: { match: { startsAt: range, winner: { not: null }, void: false } },
        select: {
          discordUserId: true,
          discordUserName: true,
          pick: true,
          scoreA: true,
          scoreB: true,
          updatedAt: true,
          match: { select: { winner: true, scoreA: true, scoreB: true } },
        },
      }),
      db().weeklyChallenge.findUnique({ where: { guildId_week: { guildId: guild, week } }, select: { closedAt: true, winnerId: true, winnerVotes: true } }),
      db().commandLog.count({ where: { command: "lfg", guildId: guild, ok: true, createdAt: range } }),
      db().supportTicket.count({ where: { guildId: guild, status: { in: ["closed", "deleted"] }, closedAt: range } }),
      db().communityRecord.findUnique({ where: { key: recapKey(guild, shiftDay(week, -7)) }, select: { data: true } }),
    ]);

    let winner: { discordUserId: string; discordUserName: string; votes: number } | null = null;
    if (challenge?.closedAt && challenge.winnerId) {
      const entry = await db().weeklyChallengeEntry.findUnique({
        where: { guildId_week_discordUserId: { guildId: guild, week, discordUserId: challenge.winnerId } },
        select: { discordUserName: true },
      });
      winner = { discordUserId: challenge.winnerId, discordUserName: entry?.discordUserName ?? "", votes: challenge.winnerVotes ?? 0 };
    }

    const trends = Object.fromEntries(Object.keys(heroesBySlug).map((slug) => [slug, trendsOf(slug)]));
    return ok({
      week,
      leaders: recapLeaders(results, week),
      predictors: recapPredictors(
        predictions.map((p) => ({
          discordUserId: p.discordUserId,
          discordUserName: p.discordUserName,
          pick: p.pick as Side,
          scoreA: p.scoreA,
          scoreB: p.scoreB,
          updatedAt: p.updatedAt,
          result: p.match.winner === 1 || p.match.winner === 2 ? { winner: p.match.winner, scoreA: p.match.scoreA, scoreB: p.match.scoreB } : null,
        })),
      ),
      challenge: winner,
      hero: mostPickedHero(trends, heroesBySlug, week),
      lfgPosts: lfg,
      ticketsClosed: tickets,
      previousMembers: recordedMembers(before?.data),
    });
  });
}
