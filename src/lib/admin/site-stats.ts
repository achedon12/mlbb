import { limited, pivot } from "@/lib/bot/stats";
import { listBuilds } from "@/lib/community-builds-store";
import { db } from "@/lib/db";
import { subscriberFigures } from "@/lib/push-server";
import { reminderMonths } from "@/lib/reminder-server";
import { countIn, type Point, type SitePeriod } from "./period";

/**
 * The site's own figures, for its admin panel: accounts, community,
 * moderation (database), community builds and notifications (files). Counts
 * only: no name, no id, no address leaves this module.
 */

type Windowed = { total: number; current: number; previous: number };

export async function communityFigures(p: SitePeriod, now = new Date()) {
  const { previousSince: before, since, until } = p;
  const [members, sync, optIns, forum, cards, memberDays, postDays] = await limited([
    () => db().$queryRaw<(Windowed & { game: number; discord: number; linked: number; banned: number })[]>`
      SELECT COUNT(*)::int AS "total",
             (COUNT(*) FILTER (WHERE "firstSeenAt" >= ${since} AND "firstSeenAt" < ${until}))::int AS "current",
             (COUNT(*) FILTER (WHERE "firstSeenAt" >= ${before} AND "firstSeenAt" < ${since}))::int AS "previous",
             (COUNT(*) FILTER (WHERE "provider" = 'game'))::int AS "game",
             (COUNT(*) FILTER (WHERE "provider" = 'discord'))::int AS "discord",
             (COUNT(*) FILTER (WHERE "linkedTo" IS NOT NULL))::int AS "linked",
             (COUNT(*) FILTER (WHERE "bannedAt" IS NOT NULL AND ("banUntil" IS NULL OR "banUntil" > ${now})))::int AS "banned"
      FROM "CommunityMember"`,
    () => db().$queryRaw<(Windowed & { active: number })[]>`
      SELECT COUNT(*)::int AS "total",
             (COUNT(*) FILTER (WHERE "createdAt" >= ${since} AND "createdAt" < ${until}))::int AS "current",
             (COUNT(*) FILTER (WHERE "createdAt" >= ${before} AND "createdAt" < ${since}))::int AS "previous",
             (COUNT(*) FILTER (WHERE "updatedAt" >= ${since}))::int AS "active"
      FROM "PlayerSync"`,
    () => db().$queryRaw<{ profiles: number; collections: number; discordCards: number }[]>`
      SELECT (SELECT COUNT(*) FROM "PlayerProfile" WHERE "public")::int AS "profiles",
             (SELECT COUNT(*) FROM "SkinCollection")::int AS "collections",
             (SELECT COUNT(*) FROM "ProfileCard")::int AS "discordCards"`,
    () => db().$queryRaw<(Windowed & { kind: "thread" | "post" | "vote" })[]>`
      SELECT 'thread' AS "kind", COUNT(*)::int AS "total",
             (COUNT(*) FILTER (WHERE "createdAt" >= ${since} AND "createdAt" < ${until}))::int AS "current",
             (COUNT(*) FILTER (WHERE "createdAt" >= ${before} AND "createdAt" < ${since}))::int AS "previous"
      FROM "ForumThread" WHERE "deletedAt" IS NULL
      UNION ALL
      SELECT 'post', COUNT(*)::int,
             (COUNT(*) FILTER (WHERE "createdAt" >= ${since} AND "createdAt" < ${until}))::int,
             (COUNT(*) FILTER (WHERE "createdAt" >= ${before} AND "createdAt" < ${since}))::int
      FROM "ForumPost" WHERE "deletedAt" IS NULL
      UNION ALL
      SELECT 'vote', COUNT(*)::int,
             (COUNT(*) FILTER (WHERE "createdAt" >= ${since} AND "createdAt" < ${until}))::int,
             (COUNT(*) FILTER (WHERE "createdAt" >= ${before} AND "createdAt" < ${since}))::int
      FROM "ForumVote"`,
    () => db().teammateCard.count({ where: { expiresAt: { gt: now }, hiddenAt: null } }),
    () => db().$queryRaw<{ key: string; name: string; value: number }[]>`
      SELECT to_char("firstSeenAt", 'YYYY-MM-DD') AS "key", 'accounts' AS "name", COUNT(*)::int AS "value"
      FROM "CommunityMember" WHERE "firstSeenAt" >= ${since} AND "firstSeenAt" < ${until} GROUP BY 1`,
    () => db().$queryRaw<{ key: string; name: string; value: number }[]>`
      SELECT to_char("createdAt", 'YYYY-MM-DD') AS "key", 'threads' AS "name", COUNT(*)::int AS "value"
      FROM "ForumThread" WHERE "deletedAt" IS NULL AND "createdAt" >= ${since} AND "createdAt" < ${until} GROUP BY 1
      UNION ALL
      SELECT to_char("createdAt", 'YYYY-MM-DD'), 'replies', COUNT(*)::int
      FROM "ForumPost" WHERE "deletedAt" IS NULL AND "createdAt" >= ${since} AND "createdAt" < ${until} GROUP BY 1`,
  ] as const);
  const of = (kind: "thread" | "post" | "vote"): Windowed => forum.find((r) => r.kind === kind) ?? { total: 0, current: 0, previous: 0 };
  return {
    accounts: members[0],
    sync: sync[0],
    optIns: optIns[0],
    forum: { threads: of("thread"), replies: of("post"), votes: of("vote") },
    cards,
    accountDays: pivot(memberDays, p.keys) as Point[],
    forumDays: pivot(postDays, p.keys) as Point[],
  };
}
export type CommunityFigures = Awaited<ReturnType<typeof communityFigures>>;

/** What waits for a moderator: reported posts (several reports on one count once), and error reports on the data pages. */
export async function moderationFigures() {
  const [row] = await db().$queryRaw<{ reports: number; oldestReport: Date | null; dataReports: number; oldestDataReport: Date | null }[]>`
    SELECT (SELECT COUNT(*) FROM (SELECT DISTINCT "kind", "targetId" FROM "CommunityReport" WHERE "resolvedAt" IS NULL) t)::int AS "reports",
           (SELECT MIN("createdAt") FROM "CommunityReport" WHERE "resolvedAt" IS NULL) AS "oldestReport",
           (SELECT COUNT(*) FROM "DataReport" WHERE "resolvedAt" IS NULL)::int AS "dataReports",
           (SELECT MIN("createdAt") FROM "DataReport" WHERE "resolvedAt" IS NULL) AS "oldestDataReport"`;
  return row;
}
export type ModerationFigures = Awaited<ReturnType<typeof moderationFigures>>;

export async function buildFigures(p: SitePeriod) {
  const builds = await listBuilds();
  const votes = builds.flatMap((b) => b.votes.map((v) => v.at));
  const byHero = new Map<string, number>();
  for (const b of builds) byHero.set(b.build.hero, (byHero.get(b.build.hero) ?? 0) + 1);
  return {
    builds: { total: builds.length, ...countIn(builds.map((b) => b.createdAt), p) } satisfies Windowed,
    votes: { total: votes.length, ...countIn(votes, p) } satisfies Windowed,
    heroes: [...byHero].map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug)).slice(0, 8),
  };
}
export type BuildFigures = Awaited<ReturnType<typeof buildFigures>>;

export async function notificationFigures(p: SitePeriod) {
  const [subscribers, months] = await Promise.all([subscriberFigures(), reminderMonths()]);
  return {
    subscribers: { total: subscribers.created.length, ...countIn(subscribers.created, p) } satisfies Windowed,
    locales: subscribers.locales,
    reminders: months.reduce((n, m) => n + m.count, 0),
    months,
  };
}
export type NotificationFigures = Awaited<ReturnType<typeof notificationFigures>>;
