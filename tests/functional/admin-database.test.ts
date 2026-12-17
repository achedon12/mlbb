import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The admin panels' lists and figures against a real Postgres: search,
 * filters, sorting and paging of the servers, one server, failed deliveries,
 * subscriptions, community counts. Same disposable database as
 * `bot-database.test.ts`; skipped without TEST_DATABASE_URL.
 */
const url = process.env.TEST_DATABASE_URL?.trim();
const g = (n: number) => `1${String(n).padStart(17, "0")}`;
const NOW = new Date("2026-12-16T10:00:00Z");
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3600_000);

describe.skipIf(!url)("admin lists and figures", async () => {
  if (!url) return;
  process.env.DATABASE_URL = url;
  const { db } = await import("@/lib/db");
  const lists = await import("@/lib/bot/admin-lists");
  const stats = await import("@/lib/bot/stats");
  const { communityFigures, moderationFigures } = await import("@/lib/admin/site-stats");
  const { sitePeriod } = await import("@/lib/admin/period");

  beforeAll(async () => {
    await db().$executeRaw`TRUNCATE "Guild", "Announcement", "CommandLog", "DailyResult", "CommunityMember", "ForumThread", "ForumVote", "CommunityReport", "DataReport", "PlayerSync" RESTART IDENTITY CASCADE`;
    await db().guild.createMany({
      data: Array.from({ length: 30 }, (_, i) => ({
        id: g(i + 1),
        name: i === 0 ? "100%_legend" : `Server ${i + 1}`,
        memberCount: i + 1,
        joinedAt: ago(24 * (i + 1)),
        leftAt: i === 29 ? ago(5) : null,
      })),
    });
    await db().guildSettings.createMany({
      data: [
        { guildId: g(1), patchesChannelId: "5", dailyQuizChannelId: "5", dailyHourUtc: 9 },
        { guildId: g(2), patchesChannelId: "5", patchesFailing: true, botUpdatesOff: true },
        { guildId: g(30), patchesChannelId: "5", dailyQuizChannelId: "5" },
      ],
    });
    await db().commandLog.createMany({
      data: [
        ...Array.from({ length: 5 }, () => ({ command: "hero", guildId: g(3), locale: "fr", durationMs: 10, ok: true, createdAt: ago(3) })),
        { command: "hero", guildId: g(3), locale: "fr", durationMs: 900, ok: false, createdAt: ago(3) },
        { command: "hero", guildId: g(4), locale: "fr", durationMs: 10, ok: true, createdAt: ago(24 * 40) },
      ],
    });
    await db().announcement.create({
      data: {
        type: "patches",
        key: "1.9",
        payload: {},
        createdAt: ago(2),
        deliveries: { create: [{ guildId: g(1), status: "sent", sentAt: ago(1) }, { guildId: g(2), status: "forbidden", error: "Missing Access", sentAt: ago(1) }] },
      },
    });
    await db().communityMember.createMany({
      data: [
        { accountId: "a", name: "A", firstSeenAt: ago(48) },
        { accountId: "b", name: "B", firstSeenAt: ago(48), provider: "discord", linkedTo: "a", bannedAt: ago(1) },
        { accountId: "c", name: "C", firstSeenAt: ago(24 * 10), bannedAt: ago(100), banUntil: ago(50) },
      ],
    });
    await db().forumThread.createMany({
      data: [
        { category: "x", title: "t", body: "b", authorId: "a", authorName: "A", createdAt: ago(30) },
        { category: "x", title: "t", body: "b", authorId: "a", authorName: "A", createdAt: ago(30), deletedAt: ago(1) },
      ],
    });
    await db().communityReport.createMany({
      data: ["b", "c"].map((reporterId) => ({ kind: "thread", targetId: 1, reporterId, authorId: "a", reason: "spam", createdAt: ago(20) })),
    });
  });
  afterAll(() => db().$disconnect());

  const names = async (query: Record<string, string>) => (await lists.listServers(lists.serverQuery(query), NOW)).rows.map((r) => r.name);

  it("pages, sorts and filters the servers", async () => {
    const first = await lists.listServers(lists.serverQuery({}), NOW);
    expect(first).toMatchObject({ total: 29, page: 1 });
    expect(first.rows).toHaveLength(25);
    expect(first.rows[0].memberCount).toBe(29);
    expect((await lists.listServers(lists.serverQuery({ page: "99" }), NOW)).page).toBe(2);
    expect((await names({ sort: "activity" }))[0]).toBe("Server 3");
    expect((await names({ sort: "joined" }))[0]).toBe("100%_legend");
    expect(await names({ state: "left" })).toEqual(["Server 30"]);
    expect(await names({ state: "failing" })).toEqual(["Server 2"]);
    expect((await lists.listServers(lists.serverQuery({ state: "all" }), NOW)).total).toBe(30);
  });

  it("searches as typed, by name or id, whatever the text", async () => {
    expect(await names({ q: "0%_LEG" })).toEqual(["100%_legend"]);
    expect(await names({ q: "%" })).toEqual(["100%_legend"]);
    expect(await names({ q: g(7) })).toEqual(["Server 7"]);
    expect(await names({ q: "'; DROP TABLE \"Guild\"; --" })).toEqual([]);
  });

  it("details one server, or none", async () => {
    const detail = await lists.serverDetail(g(3), NOW);
    expect(detail?.commands).toEqual([{ command: "hero", count: 6, errors: 1, p95: 900 }]);
    expect(detail?.days).toHaveLength(30);
    expect((await lists.serverDetail(g(2), NOW))?.deliveries[0]).toMatchObject({ status: "forbidden", error: "Missing Access" });
    expect(await lists.serverDetail(g(99), NOW)).toBeNull();
    expect(await lists.serverDetail("1 OR 1=1", NOW)).toBeNull();
  });

  it("says where announcements stand and what failed", async () => {
    const [last] = await lists.listAnnouncements(5, NOW);
    expect(last).toMatchObject({ type: "patches", sent: 1, forbidden: 1, failed: 0, pending: 0 });
    const since = ago(24);
    expect((await lists.listFailures(lists.failureQuery({}), since)).rows[0]).toMatchObject({ guild: { name: "Server 2" }, status: "forbidden" });
    expect((await lists.listFailures(lists.failureQuery({ status: "failed" }), since)).total).toBe(0);
    expect((await lists.listFailures(lists.failureQuery({ type: "skins" }), since)).total).toBe(0);
  });

  it("counts what present servers turned on", async () => {
    const rows = await lists.subscriptions();
    expect(rows.find((r) => r.type === "patches")).toEqual({ type: "patches", servers: 2, failing: 1 });
    expect(rows.find((r) => r.type === "botUpdates")).toEqual({ type: "botUpdates", servers: 28, failing: 0 });
    const daily = await lists.dailySubscriptions();
    expect(daily.games.find((x) => x.field === "dailyQuizChannelId")?.servers).toBe(1);
    expect(daily.hours[9].servers).toBe(1);
    expect(daily.hours[12].servers).toBe(0);
  });

  it("splits deliveries per bucket and status", async () => {
    const a = await stats.announcementStats("24h", NOW);
    expect(a).toMatchObject({ sent: 1, failed: 1 });
    expect(a.perBucket.find((b) => b.values.sent)?.values).toEqual({ sent: 1, forbidden: 1 });
    expect(await stats.dailyStats("7d", NOW)).toMatchObject({ players: 0, topGuilds: [] });
  });

  it("counts accounts, messages and what waits for a moderator", async () => {
    const f = await communityFigures(sitePeriod("7d", NOW), NOW);
    expect(f.accounts).toMatchObject({ total: 3, current: 2, previous: 1, game: 2, discord: 1, linked: 1, banned: 1 });
    expect(f.forum.threads).toMatchObject({ total: 1, current: 1 });
    expect(f.accountDays.reduce((n, d) => n + (d.values.accounts ?? 0), 0)).toBe(2);
    expect(await moderationFigures()).toMatchObject({ reports: 1, oldestReport: ago(20), dataReports: 0, oldestDataReport: null });
  });
});
