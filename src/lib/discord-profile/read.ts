import { profile, seasonHeroes, seasons, statistics, type Result } from "@/lib/mlbb-auth";
import { buildSnapshot, keepFigures, type ProfileSnapshot } from "./snapshot";

/** Statistics are often down: the card keeps what was readable, and `previous` figures when none was. */
export async function readCardFigures(token: string, previous: ProfileSnapshot | null = null): Promise<Result<ProfileSnapshot>> {
  const [me, list, stats] = await Promise.all([profile(token), seasons(token), statistics(token)]);
  if (me.status !== "ok") return me;
  if (list.status === "expired" || stats.status === "expired") return { status: "expired" };

  const sids = list.status === "ok" && list.data.length ? list.data : stats.status === "ok" ? stats.data.seasons : [];
  const season = sids[0] ?? null;
  const heroes = season !== null ? await seasonHeroes(token, season) : null;
  if (heroes?.status === "expired") return { status: "expired" };

  const snapshot = buildSnapshot({
    profile: me.data,
    season,
    heroes: heroes?.status === "ok" ? heroes.data : null,
    stats: stats.status === "ok" ? stats.data : null,
  });
  if (!snapshot) return { status: "unavailable" };
  const figuresRead = heroes?.status === "ok" || stats.status === "ok";
  // Only the same account's: `previous` is never trusted to be the player's own.
  const same = previous !== null && previous.roleId === snapshot.roleId && previous.zoneId === snapshot.zoneId;
  return { status: "ok", data: figuresRead || !same ? snapshot : keepFigures(snapshot, previous) };
}
