import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { tournaments } from "@/lib/esports";
import { BOARD_SIZE, guildStandings, latestSlug, standings } from "@/lib/predictions/store";

/**
 * A tournament's predictions leaderboard: `?slug=` (default: the latest
 * tournament predicted) `&user=` (that member's own line, even outside the
 * top) `&guild=` (among that server's predictors only).
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const q = gate.url.searchParams;
  const user = q.get("user");
  const asked = q.get("slug");
  const guild = q.get("guild");
  if (user !== null && !isSnowflake(user)) return refusal(400, "invalid user");
  if (guild !== null && !isSnowflake(guild)) return refusal(400, "invalid server");
  if (asked !== null && !tournaments.some((t) => t.slug === asked)) return refusal(400, "unknown tournament");
  return withDatabase("predictions leaderboard", async () => {
    const slug = asked ?? (await latestSlug(guild ?? undefined)) ?? (guild ? await latestSlug() : null);
    if (!slug) return ok({ slug: null, tournament: null, url: null, entries: [], me: null, predictors: 0 });
    const board = guild ? await guildStandings(slug, guild) : await standings(slug);
    const t = tournaments.find((x) => x.slug === slug);
    return ok({
      slug,
      tournament: t?.name ?? slug,
      url: `/esports/${slug}`,
      entries: board.slice(0, BOARD_SIZE),
      me: user ? (board.find((s) => s.discordUserId === user) ?? null) : null,
      predictors: board.length,
    });
  });
}
