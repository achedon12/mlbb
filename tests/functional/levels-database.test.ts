import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Activity levels and streak reminders against a real Postgres: XP read
 * from the activity tables (a daily game counted once whatever the
 * server), level-ups claimed once per server, reminders once per day.
 *
 * Needs a migrated, disposable database (see `bot-database.test.ts`).
 * Skipped without TEST_DATABASE_URL. Every table it uses is emptied first.
 */
const url = process.env.TEST_DATABASE_URL?.trim();

describe.skipIf(!url)("levels database paths", async () => {
  if (!url) return;
  process.env.DATABASE_URL = url;
  const { db } = await import("@/lib/db");
  const { activities, levelSync, levelDone, memberActivity, remindersDue, claimReminder, setReminders, levelBoard } = await import("@/lib/community-levels/store");
  const { xpForLevel } = await import("@/lib/community-levels/logic");
  const { shiftDay } = await import("@/lib/quiz");

  const GUILD = "100000000000000001";
  const OTHER_GUILD = "100000000000000002";
  const A = "300000000000000001";
  const B = "300000000000000002";
  const now = new Date("2026-12-17T19:30:00Z");
  const today = "2026-12-17";

  beforeAll(async () => {
    await db().$transaction([
      db().communityLevel.deleteMany(),
      db().streakReminder.deleteMany(),
      db().lfgCredit.deleteMany(),
      db().dailyResult.deleteMany(),
      db().guildSettings.deleteMany(),
      db().guild.deleteMany(),
    ]);
    await db().guild.createMany({ data: [GUILD, OTHER_GUILD].map((id) => ({ id, name: id, memberCount: 10 })) });
    await db().guildSettings.create({ data: { guildId: GUILD, levelsOn: true, levelUpChannelId: "200000000000000001", streakRemindersOn: true } });
    // A: 30 days of MLBBdle found at the second guess, also played in another server (counted once).
    const rows = Array.from({ length: 30 }, (_, i) => shiftDay(today, -1 - i)).flatMap((day) => [
      { guildId: GUILD, day, game: "mlbbdle-classic", discordUserId: A, discordUserName: "A", score: 2 },
      { guildId: OTHER_GUILD, day, game: "mlbbdle-classic", discordUserId: A, discordUserName: "A", score: 2 },
    ]);
    rows.push({ guildId: GUILD, day: shiftDay(today, -1), game: "quiz", discordUserId: B, discordUserName: "B", score: 4 });
    await db().dailyResult.createMany({ data: rows });
    // Three groups the same day: two count.
    await db().lfgCredit.createMany({ data: [1, 2, 3].map((n) => ({ messageId: `40000000000000000${n}`, guildId: GUILD, authorId: B, createdAt: now })) });
  });
  afterAll(async () => {
    await db().$disconnect();
  });

  it("reads XP from the activity, a daily game once per day", async () => {
    const a = await activities([A, B]);
    expect(a.get(A)).toMatchObject({ plays: 30, quickSolves: 30 });
    expect(a.get(B)).toMatchObject({ plays: 1, quizRight: 4, lfgGroups: 2 });
    const me = await memberActivity(A, now);
    expect(me.xp).toBe(30 * 15);
    expect(me.level).toBeGreaterThanOrEqual(4);
    expect(me.xp).toBeLessThan(xpForLevel(me.level + 1));
    expect(me.streak).toEqual({ days: 30, playedToday: false });
    expect(me.reminders).toBe(true);
  });

  it("ranks a server's members", async () => {
    const board = await levelBoard(GUILD, false, B);
    expect(board.entries.map((e) => e.discordUserId)).toEqual([A, B]);
    expect(board.me?.rank).toBe(2);
  });

  it("claims a level-up once, silently the first time a member is seen", async () => {
    await db().dailyResult.createMany({
      data: Array.from({ length: 30 }, (_, i) => ({ guildId: GUILD, day: shiftDay(today, -1 - i), game: "quiz", discordUserId: A, discordUserName: "A", score: 10 })),
    });
    const first = await levelSync(null, now);
    expect(first.guilds).toEqual([{ guildId: GUILD, channelId: "200000000000000001", roles: {} }]);
    expect(first.changes).toEqual([expect.objectContaining({ guildId: GUILD, discordUserId: A, milestone: 5, announce: false })]);
    expect((await levelSync(null, now)).changes).toEqual([]);
    await levelDone(GUILD, A, 5, now);
    expect((await levelSync(null, new Date(now.getTime() + 3_600_000))).changes).toEqual([]);
  });

  it("reminds a streak once a day, never after opting out", async () => {
    const due = await remindersDue(now);
    expect(due).toEqual([{ discordUserId: A, streak: 30, guildId: GUILD, channelId: null }]);
    expect(await claimReminder(A, today, now)).toBe(true);
    expect(await claimReminder(A, today, now)).toBe(false);
    expect(await remindersDue(now)).toEqual([]);
    await setReminders(A, false, now);
    expect(await claimReminder(A, shiftDay(today, 1), now)).toBe(false);
    expect((await memberActivity(A, now)).reminders).toBe(false);
  });
});
