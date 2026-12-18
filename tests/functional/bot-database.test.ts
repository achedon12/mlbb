import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Needs a migrated, disposable database, for instance:
 *   docker run -d --rm -p 127.0.0.1:55432:5432 -e POSTGRES_PASSWORD=t postgres:17-alpine
 *   DATABASE_URL=postgresql://postgres:t@127.0.0.1:55432/postgres npx prisma migrate deploy
 *   TEST_DATABASE_URL=postgresql://postgres:t@127.0.0.1:55432/postgres npx vitest run tests/functional/bot-database.test.ts
 * Skipped without TEST_DATABASE_URL. Every table it uses is emptied first.
 */
const url = process.env.TEST_DATABASE_URL?.trim();

const SECRET = "a".repeat(64);
const g = (n: number) => `1${String(n).padStart(17, "0")}`;

describe.skipIf(!url)("bot database paths", async () => {
  if (!url) return;
  Object.assign(process.env, {
    DATABASE_URL: url,
    BOT_API_SECRET: SECRET,
    BOT_SESSION_SECRET: "b".repeat(64),
    BOT_INTERNAL_URL: "http://bot:3100",
    DISCORD_CLIENT_ID: "123456789012345678",
    DISCORD_CLIENT_SECRET: "c".repeat(32),
  });
  const { db } = await import("@/lib/db");
  const { syncGuilds, dailyGuilds, purgeExpired, DAILY_PAGE } = await import("@/lib/bot/guild-store");
  const { recordDeliveries } = await import("@/lib/bot/delivery-store");
  const { pendingAnnouncements } = await import("@/lib/bot/announcement-store");
  const { adminStats, percentile } = await import("@/lib/bot/stats");
  const { rank } = await import("@/lib/bot/leaderboard");
  const { signedHeaders } = await import("@/lib/bot/signature");
  const leaderboard = await import("@/app/api/bot/daily/leaderboard/route");
  const deliveriesRoute = await import("@/app/api/bot/deliveries/route");
  const settingsRoute = await import("@/app/api/bot/guilds/[id]/settings/route");
  const greetingFailure = await import("@/app/api/bot/guilds/[id]/greeting-failure/route");
  const autoRoleFailure = await import("@/app/api/bot/guilds/[id]/auto-role-failure/route");
  const roleMenusRoute = await import("@/app/api/bot/guilds/[id]/role-menus/route");
  const { settingsRow } = await import("@/lib/bot/settings");

  const entry = (n: number, extra: Partial<{ name: string; memberCount: number }> = {}) => ({
    id: g(n),
    name: extra.name ?? `Server ${n}`,
    icon: null,
    memberCount: extra.memberCount ?? n,
  });

  beforeAll(async () => {
    await db().$transaction([
      db().delivery.deleteMany(),
      db().roleMenu.deleteMany(),
      db().announcement.deleteMany(),
      db().guildSettings.deleteMany(),
      db().guild.deleteMany(),
      db().commandLog.deleteMany(),
      db().dailyResult.deleteMany(),
      db().vote.deleteMany(),
    ]);
  });
  afterAll(async () => {
    await db().$disconnect();
  });

  it("syncs thousands of servers in a few statements, with the same rules as one by one", async () => {
    const many = Array.from({ length: 2_345 }, (_, i) => entry(i + 1));
    expect(await syncGuilds(true, many)).toEqual({ synced: 2_345, left: 0 });
    expect(await db().guild.count()).toBe(2_345);

    // The bot reports a new name.
    const joined = (await db().guild.findUniqueOrThrow({ where: { id: g(1) } })).joinedAt;
    const again = [entry(1, { name: "Renamed" }), entry(1, { name: "Renamed twice" }), ...many.slice(1, 2_000)];
    expect(await syncGuilds(true, again)).toEqual({ synced: 2_000, left: 345 });
    const one = await db().guild.findUniqueOrThrow({ where: { id: g(1) } });
    expect(one).toMatchObject({ name: "Renamed twice", leftAt: null, joinedAt: joined });
    expect(await db().guild.count({ where: { leftAt: { not: null } } })).toBe(345);

    // A partial sync brings one back and marks nobody else.
    expect(await syncGuilds(false, [entry(2_100)])).toEqual({ synced: 1, left: 0 });
    expect((await db().guild.findUniqueOrThrow({ where: { id: g(2_100) } })).leftAt).toBeNull();
    expect(await db().guild.count({ where: { leftAt: { not: null } } })).toBe(344);
  });

  it("records a batch of deliveries at once, string ids included, and flags forbidden channels", async () => {
    const created = await db().announcement.create({ data: { type: "patches", key: "1.9.99", payload: {} } });
    await db().guildSettings.createMany({
      data: [1, 2, 3].map((n) => ({ guildId: g(n), patchesChannelId: g(900 + n) })),
    });
    const body = JSON.stringify([
      { announcementId: String(created.id), guildId: g(1), status: "failed", error: "first" },
      { announcementId: created.id, guildId: g(1), status: "sent", messageId: g(42) },
      { announcementId: created.id, guildId: g(2), status: "forbidden", error: "Missing Access" },
      { announcementId: created.id + 1000, guildId: g(3), status: "sent" },
      { announcementId: created.id, guildId: "999999999999999999", status: "sent" },
    ]);
    const path = "/api/bot/deliveries";
    const response = await deliveriesRoute.POST(
      new Request(`http://mlbb:3001${path}`, { method: "POST", headers: signedHeaders(SECRET, "POST", path, body), body }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ stored: 2 });
    expect(await db().delivery.findUniqueOrThrow({ where: { announcementId_guildId: { announcementId: created.id, guildId: g(1) } } })).toMatchObject({
      status: "sent",
      messageId: g(42),
      error: null,
    });
    expect((await db().guildSettings.findUniqueOrThrow({ where: { guildId: g(2) } })).patchesFailing).toBe(true);
    expect((await db().guildSettings.findUniqueOrThrow({ where: { guildId: g(1) } })).patchesFailing).toBe(false);
    expect(await recordDeliveries([{ announcementId: created.id, guildId: g(3), status: "sent" }])).toBe(1);
  });

  it("offers an announcement to the servers that can still receive it, and only those", async () => {
    await db().delivery.deleteMany();
    await db().guildSettings.updateMany({ data: { patchesFailing: false } });
    await db().guildSettings.update({ where: { guildId: g(2) }, data: { patchesFailing: true } });
    await recordDeliveries([{ announcementId: (await db().announcement.findFirstOrThrow()).id, guildId: g(3), status: "sent" }]);
    const pending = await pendingAnnouncements();
    expect(pending).toHaveLength(1);
    expect(pending[0].targets).toEqual([{ guildId: g(1), channelId: g(901), roleId: null }]);
  });

  it("offers a bot update to every server but those that turned it off", async () => {
    const DAY = 86_400_000;
    const ids = [g(9_001), g(9_002), g(9_003), g(9_004)];
    // There before the update, unlike the servers synced by this run.
    await db().guild.createMany({ data: ids.map((id) => ({ id, name: "S", joinedAt: new Date(Date.now() - 6 * DAY) })) });
    await db().guildSettings.createMany({
      data: [
        { guildId: ids[1], botUpdatesOff: true },
        { guildId: ids[2], botUpdatesChannelId: g(77) },
        { guildId: ids[3], dailyQuizChannelId: g(78) },
      ],
    });
    const { id } = await db().announcement.create({ data: { type: "botUpdates", key: "9.9.9", payload: {}, createdAt: new Date(Date.now() - 5 * DAY) } });
    const mine = async () =>
      ((await pendingAnnouncements()).find((p) => p.type === "botUpdates")?.targets ?? [])
        .filter((t) => ids.includes(t.guildId))
        .map((t) => [t.guildId, t.channelId, t.fallbackChannelId])
        .sort();
    expect(await mine()).toEqual([
      [ids[0], null, null],
      [ids[2], g(77), null],
      [ids[3], null, g(78)],
    ]);
    await recordDeliveries([{ announcementId: id, guildId: ids[0], status: "forbidden" }]);
    expect((await mine()).map((t) => t[0])).toEqual([ids[2], ids[3]]);
    await db().announcement.delete({ where: { id } });
    await db().guild.deleteMany({ where: { id: { in: ids } } });
  });

  it("lists one hour's daily servers, paged by id", async () => {
    const ids = Array.from({ length: DAILY_PAGE + 5 }, (_, i) => g(10 + i));
    await db().guildSettings.createMany({
      data: ids.map((id, i) => ({ guildId: id, dailyHourUtc: 7, dailyQuizChannelId: i === 0 ? null : g(5) })),
      skipDuplicates: true,
    });
    await db().guildSettings.create({ data: { guildId: g(2_100), dailyHourUtc: 8, dailyQuizChannelId: g(5) } });
    const first = await dailyGuilds(7, null);
    expect(first.guilds).toHaveLength(DAILY_PAGE);
    expect(first.guilds[0]).toEqual({ guildId: g(11), dailyMlbbdleChannelId: null, dailyQuizChannelId: g(5), dailyPickBanChannelId: null, dailyDraftSpyChannelId: null, dailyExactGoldChannelId: null });
    const second = await dailyGuilds(7, first.next);
    // g(10) has no daily channel; servers marked as left are skipped too.
    const left = await db().guild.count({ where: { id: { in: ids }, leftAt: { not: null } } });
    expect(first.guilds.length + second.guilds.length).toBe(ids.length - 1 - left);
    expect(second.next).toBeNull();
    expect((await dailyGuilds(8, null)).guilds.map((x) => x.guildId)).toEqual([g(2_100)]);
  });

  it("ranks a leaderboard from database totals exactly as from the rows", async () => {
    const rows: { guildId: string; day: string; game: string; discordUserId: string; discordUserName: string; score: number }[] = [];
    for (let u = 0; u < 80; u++) {
      for (let d = 1; d <= 1 + (u % 5); d++) {
        rows.push({
          guildId: g(1),
          day: `2026-11-${String(d).padStart(2, "0")}`,
          game: "mlbbdle-classic",
          discordUserId: g(5_000 + u),
          discordUserName: `p${u}-d${d}`,
          score: 1 + ((u * 7 + d * 3) % 6),
        });
      }
    }
    await db().dailyResult.createMany({ data: rows });
    const path = "/api/bot/daily/leaderboard?guild=" + g(1) + "&game=mlbbdle-classic&period=week&day=2026-11-05";
    const response = await leaderboard.GET(new Request(`http://mlbb:3001${path}`, { headers: signedHeaders(SECRET, "GET", path, "") }));
    expect(response.status).toBe(200);
    const { entries } = (await response.json()) as { entries: unknown[] };
    expect(entries).toEqual(rank("mlbbdle-classic", rows.map((r) => ({ ...r }))));
  });

  it("stores welcome and goodbye settings, serves them to the bot and flags a failing channel", async () => {
    const id = g(1);
    // Defaults straight from the migration: both messages off.
    expect(await db().guildSettings.findUniqueOrThrow({ where: { guildId: id } })).toMatchObject({
      welcomeChannelId: null,
      welcomeMessage: null,
      welcomeFailing: false,
      goodbyeChannelId: null,
      goodbyeMessage: null,
      goodbyeFailing: false,
    });
    const long = "é".repeat(500);
    await db().guildSettings.update({
      where: { guildId: id },
      data: { welcomeChannelId: g(77), welcomeMessage: long, goodbyeChannelId: null, goodbyeMessage: "Bye {username}" },
    });

    // Each read signs with its own second: the site refuses a signature twice.
    let second = 0;
    const read = async () => {
      const path = `/api/bot/guilds/${id}/settings`;
      const headers = signedHeaders(SECRET, "GET", path, "", Date.now() - 60_000 + 1_000 * second++);
      const response = await settingsRoute.GET(new Request(`http://mlbb:3001${path}`, { headers }), { params: Promise.resolve({ id }) });
      expect(response.status).toBe(200);
      return (await response.json()) as { welcome: unknown; goodbye: unknown };
    };
    const fail = async (kind: string) => {
      const path = `/api/bot/guilds/${id}/greeting-failure`;
      const body = JSON.stringify({ kind });
      return greetingFailure.POST(
        new Request(`http://mlbb:3001${path}`, { method: "POST", headers: signedHeaders(SECRET, "POST", path, body), body }),
        { params: Promise.resolve({ id }) },
      );
    };

    expect(await read()).toMatchObject({
      welcome: { channelId: g(77), message: long, failing: false },
      goodbye: { channelId: null, message: "Bye {username}", failing: false },
    });
    expect(await (await fail("welcome")).json()).toEqual({ ok: true, marked: 1 });
    // A message that is off has nothing to fail.
    expect(await (await fail("goodbye")).json()).toEqual({ ok: true, marked: 0 });
    expect((await fail("announcement")).status).toBe(400);
    expect(await read()).toMatchObject({ welcome: { failing: true }, goodbye: { failing: false } });

    // Saving from the dashboard clears the flag, as for announcements.
    const row = settingsRow({
      announcements: {
        patches: { channelId: g(901), roleId: null },
        skins: { channelId: null, roleId: null },
        events: { channelId: null, roleId: null },
        advanceServer: { channelId: null, roleId: null },
        esports: { channelId: null, roleId: null },
      },
      dailyMlbbdleChannelId: null,
      dailyQuizChannelId: null, dailyPickBanChannelId: null, dailyDraftSpyChannelId: null, dailyExactGoldChannelId: null,
      dailyHourUtc: 12,
      botUpdates: { off: false, channelId: null },
      welcome: { channelId: g(77), message: null },
      goodbye: { channelId: null, message: "Bye {username}" },
      autoRoles: { roleIds: [], botRoleIds: [] },
    });
    await db().guildSettings.update({ where: { guildId: id }, data: row });
    expect(await read()).toMatchObject({ welcome: { channelId: g(77), message: null, failing: false } });
  });

  it("stores the auto-roles, serves them to the bot and flags them failing", async () => {
    const id = g(990);
    // Defaults straight from the migration, written by SQL alone: off, for people and bots.
    await db().guild.upsert({ where: { id }, create: entry(990), update: {} });
    await db().guildSettings.deleteMany({ where: { guildId: id } });
    await db().$executeRaw`INSERT INTO "GuildSettings" ("guildId", "updatedAt") VALUES (${id}, now())`;
    expect(await db().guildSettings.findUniqueOrThrow({ where: { guildId: id } })).toMatchObject({
      autoRoleIds: [],
      botAutoRoleIds: [],
      autoRoleFailing: false,
      autoRoleFailReason: null,
      autoRolesConfiguredBy: null,
    });

    let second = 0;
    const read = async () => {
      const path = `/api/bot/guilds/${id}/settings`;
      const headers = signedHeaders(SECRET, "GET", path, "", Date.now() - 50_000 + 1_000 * second++);
      const response = await settingsRoute.GET(new Request(`http://mlbb:3001${path}`, { headers }), { params: Promise.resolve({ id }) });
      expect(response.status).toBe(200);
      return ((await response.json()) as { autoRoles: unknown }).autoRoles;
    };
    const fail = async (body = "{}") => {
      const path = `/api/bot/guilds/${id}/auto-role-failure`;
      return autoRoleFailure.POST(
        new Request(`http://mlbb:3001${path}`, {
          method: "POST",
          headers: signedHeaders(SECRET, "POST", path, body, Date.now() - 50_000 + 1_000 * second++),
          body,
        }),
        { params: Promise.resolve({ id }) },
      );
    };

    expect(await read()).toEqual({ roleIds: [], botRoleIds: [], failing: false, failReason: null, configuredBy: null });
    // Off: nothing to fail.
    expect(await (await fail()).json()).toEqual({ ok: true, marked: 0 });

    await db().guildSettings.update({
      where: { guildId: id },
      data: { autoRoleIds: [g(501), g(502), g(503)], botAutoRoleIds: [g(504)], autoRolesConfiguredBy: g(600) },
    });
    expect(await read()).toEqual({ roleIds: [g(501), g(502), g(503)], botRoleIds: [g(504)], failing: false, failReason: null, configuredBy: g(600) });
    expect(await (await fail()).json()).toEqual({ ok: true, marked: 1 });
    expect((await fail(JSON.stringify({ roleId: g(501) }))).status).toBe(400);
    expect(await read()).toMatchObject({ failing: true, failReason: "bot" });
    // The manager who chose them left or lost the permission: said as such.
    expect(await (await fail(JSON.stringify({ reason: "granter" }))).json()).toEqual({ ok: true, marked: 1 });
    expect(await read()).toMatchObject({ failing: true, failReason: "granter", configuredBy: g(600) });
    expect((await fail(JSON.stringify({ reason: "admin" }))).status).toBe(400);

    // Bots' roles alone still count as configured.
    await db().guildSettings.update({ where: { guildId: id }, data: { autoRoleIds: [], autoRoleFailing: false } });
    expect(await (await fail()).json()).toEqual({ ok: true, marked: 1 });
  });

  it("stores role menus, serves a server's own to the bot and drops them with the server", async () => {
    const id = g(991);
    const other = g(992);
    for (const [guildId, n] of [[id, 991], [other, 992]] as const) await db().guild.upsert({ where: { id: guildId }, create: entry(n), update: {} });
    const options = [
      { roleId: g(701), label: "Epic", emoji: `<:rank_epic:${g(801)}>` },
      { roleId: g(702), label: "Legend", emoji: null },
    ];
    const menu = await db().roleMenu.create({ data: { guildId: id, channelId: g(901), title: "Rank", options, configuredBy: g(600) } });
    // Defaults from the migration: single mode, never published.
    expect(menu).toMatchObject({ mode: "single", description: null, messageId: null, messageChannelId: null, publishedAt: null });
    await db().roleMenu.create({ data: { guildId: other, channelId: g(902), title: "Elsewhere", options, configuredBy: g(600) } });

    let second = 0;
    const read = async (guildId: string) => {
      const path = `/api/bot/guilds/${guildId}/role-menus`;
      const headers = signedHeaders(SECRET, "GET", path, "", Date.now() - 40_000 + 1_000 * second++);
      const response = await roleMenusRoute.GET(new Request(`http://mlbb:3001${path}`, { headers }), { params: Promise.resolve({ id: guildId }) });
      expect(response.status).toBe(200);
      return ((await response.json()) as { menus: { id: number; title: string; options: unknown }[] }).menus;
    };
    const menus = await read(id);
    expect(menus).toHaveLength(1);
    expect(menus[0]).toMatchObject({ id: menu.id, title: "Rank", mode: "single", options, configuredBy: g(600) });

    // A server the bot left serves none, and its menus go with it.
    await db().guild.update({ where: { id }, data: { leftAt: new Date() } });
    expect(await read(id)).toEqual([]);
    await db().guild.delete({ where: { id } });
    expect(await db().roleMenu.count({ where: { guildId: id } })).toBe(0);
    expect(await db().roleMenu.count({ where: { guildId: other } })).toBe(1);
  });

  it("deletes a left server's community data 30 days on, and nothing of the servers still there", async () => {
    const left = g(981);
    const kept = g(982);
    const member = g(650);
    const old = new Date(Date.now() - 31 * 86_400_000);
    const both = { guildId: { in: [left, kept] } };
    await db().$transaction([
      db().communityLevel.deleteMany({ where: both }),
      db().lfgCredit.deleteMany({ where: both }),
      db().weeklyChallengeEntry.deleteMany({ where: both }),
      db().weeklyChallenge.deleteMany({ where: both }),
      db().communityTierPost.deleteMany({ where: both }),
      db().predictionMatch.deleteMany({ where: { slug: "purge-test" } }),
      db().communityRecord.deleteMany({ where: { OR: [{ key: { contains: left } }, { key: { contains: kept } }] } }),
    ]);
    await db().guild.upsert({ where: { id: left }, create: { ...entry(981), leftAt: old }, update: { leftAt: old } });
    await db().guild.upsert({ where: { id: kept }, create: entry(982), update: { leftAt: null } });
    const match = await db().predictionMatch.create({ data: { slug: "purge-test", key: `m-${Date.now()}`, teamA: "A", teamB: "B", startsAt: old, bestOf: 3 } });
    for (const guildId of [left, kept]) {
      await db().communityLevel.create({ data: { guildId, discordUserId: member, milestone: 5 } });
      await db().lfgCredit.create({ data: { messageId: `${guildId}7`, guildId, authorId: member } });
      await db().weeklyChallenge.create({ data: { guildId, week: "2026-11-02", winnerId: member } });
      await db().weeklyChallengeEntry.create({ data: { guildId, week: "2026-11-02", discordUserId: member, discordUserName: "Player", messageId: `${guildId}8`, postedAt: old } });
      await db().predictionPost.create({ data: { matchId: match.id, guildId } });
      await db().communityTierPost.create({ data: { month: "2026-11", guildId } });
      await db().communityRecord.createMany({
        data: [`weekly:${guildId}:2026-11-02`, `role:weekly:${guildId}`, `recap:${guildId}:2026-11-02`].map((key) => ({ key, status: "done" })),
      });
    }
    await db().prediction.create({ data: { matchId: match.id, discordUserId: member, discordUserName: "Player", pick: 1, guildId: left } });

    await purgeExpired();

    expect(await db().guild.count({ where: { id: left } })).toBe(0);
    for (const count of [
      (where: { guildId: string }) => db().communityLevel.count({ where }),
      (where: { guildId: string }) => db().lfgCredit.count({ where }),
      (where: { guildId: string }) => db().weeklyChallenge.count({ where }),
      (where: { guildId: string }) => db().weeklyChallengeEntry.count({ where }),
      (where: { guildId: string }) => db().predictionPost.count({ where }),
      (where: { guildId: string }) => db().communityTierPost.count({ where }),
    ]) {
      expect(await count({ guildId: left })).toBe(0);
      expect(await count({ guildId: kept })).toBe(1);
    }
    expect(await db().communityRecord.count({ where: { key: { contains: left } } })).toBe(0);
    expect(await db().communityRecord.count({ where: { key: { contains: kept } } })).toBe(3);
    // The prediction stays for the tournament, without the server.
    expect(await db().prediction.findUniqueOrThrow({ where: { matchId_discordUserId: { matchId: match.id, discordUserId: member } } })).toMatchObject({ guildId: null });
    await db().predictionMatch.delete({ where: { id: match.id } });
  });

  it("computes the admin figures in the database, p95 by nearest rank", async () => {
    const now = new Date();
    const durations = Array.from({ length: 237 }, (_, i) => (i * 37) % 1_000);
    await db().commandLog.createMany({
      data: durations.map((ms, i) => ({ command: i % 3 ? "hero" : "build", guildId: null, locale: "en", durationMs: ms, ok: i % 10 !== 0 })),
    });
    const stats = await adminStats("24h", now);
    expect(stats.commands.total).toBe(237);
    expect(stats.commands.p95).toBe(percentile(durations, 95));
    expect(stats.commands.errorRate).toBeCloseTo(24 / 237);
    const hero = durations.filter((_, i) => i % 3);
    const heroErrors = durations.filter((_, i) => i % 3 && i % 10 === 0).length;
    expect(stats.commands.top[0]).toEqual({ command: "hero", count: hero.length, errors: heroErrors, p95: percentile(hero, 95) });
    // By hour over 24 h: every row of this test lands in the last bucket.
    expect(stats.commands.perBucket).toHaveLength(24);
    expect(stats.commands.perBucket.at(-1)).toMatchObject({ total: 237, errors: 24, values: { hero: hero.length, build: 237 - hero.length } });
    expect(stats.commands.perBucket.at(-1)?.p95).toBe(percentile(durations, 95));
    expect(stats.commands.series).toEqual(["hero", "build"]);
    expect(stats.kpis.commands).toEqual({ current: 237, previous: 0 });
    expect(stats.servers.flow.at(-1)?.joins).toBe(await db().guild.count());
    expect(stats.servers.joins.current).toBe(await db().guild.count());
    expect(stats.kpis.servers.current).toBe(await db().guild.count({ where: { leftAt: null } }));
    expect(stats.announcements.byType.find((t) => t.type === "patches")).toBeDefined();

    // The window before counts apart: yesterday's commands are the delta's base.
    await db().commandLog.create({
      data: { command: "hero", guildId: g(1), locale: "fr", durationMs: 5, ok: true, createdAt: new Date(now.getTime() - 30 * 3600_000) },
    });
    const again = await adminStats("24h", now);
    expect(again.kpis.commands).toEqual({ current: 237, previous: 1 });
    expect((await adminStats("7d", now)).commands.topGuilds[0]).toMatchObject({ id: g(1), count: 1 });
    // Distinct players per puzzle day, inside the 30-day window.
    const today = now.toISOString().slice(0, 10);
    await db().dailyResult.createMany({
      data: [g(1), g(2)].flatMap((guildId) =>
        ["quiz", "mlbbdle-skill"].map((game) => ({ guildId, day: today, game, discordUserId: g(7_000), discordUserName: "x", score: 1 })),
      ),
    });
    await db().dailyResult.create({ data: { guildId: g(1), day: today, game: "quiz", discordUserId: g(7_001), discordUserName: "y", score: 1 } });
    const daily = (await adminStats("24h", now)).daily;
    // A week of days even for 24 h; distinct players per game and over the window.
    expect(daily.perDay).toHaveLength(7);
    expect(daily.perDay.at(-1)).toEqual({ day: today, values: { quiz: 2, "mlbbdle-skill": 1 } });
    expect(daily.games).toEqual(["mlbbdle-skill", "quiz"]);
    expect(daily.players).toBe(2);
  });
});
