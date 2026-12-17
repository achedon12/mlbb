import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { rankWeek } from "@/lib/bot/weekly";
import { isValidDay, shiftDay } from "@/lib/quiz";

/**
 * A server's week at the daily games (MLBBdle and quiz played through the
 * bot, by Discord id): `?guild=&week=YYYY-MM-DD`, the week's Monday. The
 * points and streaks are `rankWeek`'s; earlier days are read for the streaks.
 */
export const dynamic = "force-dynamic";

/** Streaks are counted back this far at most. */
const STREAK_DAYS = 60;

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const q = gate.url.searchParams;
  const guild = q.get("guild") ?? "";
  const week = q.get("week") ?? "";
  if (!isSnowflake(guild) || !isValidDay(week) || new Date(`${week}T00:00:00Z`).getUTCDay() !== 1) return refusal(400, "invalid server or week");
  return withDatabase("weekly leaderboard", async () => {
    const rows = await db().dailyResult.findMany({
      where: { guildId: guild, day: { gte: shiftDay(week, -STREAK_DAYS), lte: shiftDay(week, 6) } },
      select: { discordUserId: true, discordUserName: true, day: true, game: true, score: true },
    });
    return ok({ week, entries: rankWeek(rows, week) });
  });
}
