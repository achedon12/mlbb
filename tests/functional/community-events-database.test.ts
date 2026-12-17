import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Community events of every server against a real Postgres: a post claimed
 * per server, predictions ranked among a server's own members, one tier list
 * for all, a weekly challenge per server.
 *
 * Needs a migrated, disposable database (see `bot-database.test.ts`).
 * Skipped without TEST_DATABASE_URL. Every table it uses is emptied first.
 */
const url = process.env.TEST_DATABASE_URL?.trim();

describe.skipIf(!url)("community events database paths", async () => {
  if (!url) return;
  process.env.DATABASE_URL = url;
  const { db } = await import("@/lib/db");
  const predictions = await import("@/lib/predictions/store");
  const events = await import("@/lib/community-events/store");

  const G1 = "100000000000000001";
  const G2 = "100000000000000002";
  const A = "300000000000000001";
  const B = "300000000000000002";
  const now = new Date("2026-12-17T10:00:00Z");
  let match = 0;

  beforeAll(async () => {
    await db().$transaction([
      db().prediction.deleteMany(),
      db().predictionPost.deleteMany(),
      db().predictionMatch.deleteMany(),
      db().communityTierPost.deleteMany(),
      db().communityTierVote.deleteMany(),
      db().communityTierMonth.deleteMany(),
      db().weeklyChallengeEntry.deleteMany(),
      db().weeklyChallenge.deleteMany(),
    ]);
    const row = await db().predictionMatch.create({
      data: { slug: "m8", key: "m8:1", teamA: "ONIC", teamB: "Falcons", startsAt: new Date("2026-12-17T12:00:00Z"), bestOf: 5 },
    });
    match = row.id;
  });
  afterAll(async () => {
    await db().$disconnect();
  });

  it("claims a match's post once per server, a lease freed on failure", async () => {
    expect(await predictions.claimPost(match, G1, now)).toBe(true);
    expect(await predictions.claimPost(match, G1, now)).toBe(false);
    expect(await predictions.claimPost(match, G2, now)).toBe(true);
    await predictions.releasePost(match, G2);
    expect(await predictions.claimPost(match, G2, now)).toBe(true);
    expect(await predictions.markMatch(match, { posted: { channelId: "200000000000000001", messageId: "600000000000000001" } }, now, G1)).toBe(true);
    // Posted there: never claimed again, even once the lease ran out.
    expect(await predictions.claimPost(match, G1, new Date(now.getTime() + 3_600_000))).toBe(false);
    expect(await predictions.latestSlug(G1)).toBe("m8");
    expect(await predictions.latestSlug(G2)).toBeNull();
  });

  it("takes a vote once posted somewhere, and ranks a server's own predictors", async () => {
    expect((await predictions.vote(match, { discordUserId: A, discordUserName: "Ana", guildId: G1 }, { pick: 1, scoreA: 3, scoreB: 0 }, now)).status).toBe("ok");
    expect((await predictions.vote(match, { discordUserId: B, discordUserName: "Ben", guildId: G2 }, { pick: 2, scoreA: null, scoreB: null }, now)).status).toBe("ok");
    await db().predictionMatch.update({ where: { id: match }, data: { winner: 1, scoreA: 3, scoreB: 0 } });
    const all = await predictions.standings("m8");
    expect(all.map((s) => s.discordUserId)).toEqual([A, B]);
    expect((await predictions.guildStandings("m8", G1)).map((s) => [s.discordUserId, s.rank])).toEqual([[A, 1]]);
    expect((await predictions.guildStandings("m8", G2)).map((s) => [s.discordUserId, s.rank])).toEqual([[B, 1]]);
  });

  it("opens the tier vote per server, and computes one result for all", async () => {
    const month = "2026-12";
    expect(await events.claimMonth(month, "open", now, G1)).toBe(true);
    expect(await events.claimMonth(month, "open", now, G1)).toBe(false);
    expect(await events.claimMonth(month, "open", now, G2)).toBe(true);
    await events.markOpened(month, G1, "200000000000000001", "600000000000000010", now);
    expect(await events.monthState(month, G1)).toMatchObject({ opened: true, messageId: "600000000000000010" });
    expect(await events.monthState(month, G2)).toMatchObject({ opened: false });
    // Results: only a server that posted the vote closes it.
    expect(await events.claimMonth(month, "close", now, G2)).toBe(false);
    expect(await events.claimMonth(month, "close", now, G1)).toBe(true);
    const first = await events.computeResults(month, now);
    const again = await events.computeResults(month, new Date(now.getTime() + 60_000));
    expect(again).toEqual(first);
    await events.markClosed(month, G1, "600000000000000011", now);
    expect(await events.monthState(month, G1)).toMatchObject({ closed: true });
  });

  it("runs a challenge week per server, entries kept apart", async () => {
    const week = "2026-12-14";
    for (const g of [G1, G2]) {
      expect(await events.claimWeek(week, "open", now, g)).toBe(true);
      await events.markWeekOpened(week, g, { challengeId: `c-${g}`, channelId: "200000000000000002", messageId: `70000000000000000${g.slice(-1)}`, threadId: null }, now);
    }
    const entry = (user: string, message: string) => ({ discordUserId: user, discordUserName: user, messageId: message, postedAt: now.toISOString() });
    expect(await events.addEntries(week, G1, [entry(A, "800000000000000001")], null)).toEqual(["800000000000000001"]);
    // The same member in another server: an entry there too.
    expect(await events.addEntries(week, G2, [entry(A, "800000000000000002")], null)).toEqual(["800000000000000002"]);
    expect(await events.addEntries(week, G1, [entry(A, "800000000000000003")], null)).toEqual([]);
    expect((await events.challengeState(week, G1)).entries.map((e) => e.messageId)).toEqual(["800000000000000001"]);
    expect((await events.challengeState(week, G2)).week?.challengeId).toBe(`c-${G2}`);
  });
});
