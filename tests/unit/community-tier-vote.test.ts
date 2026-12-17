import { describe, expect, it } from "vitest";
import { isMonth, parisMonth, tallyTierVotes, tierOf, type VoteRow } from "@/lib/community-events/tier-vote";

/**
 * The official Discord server's monthly community tier list: votes turned
 * into scores (the share of a lane's voters who named the hero) and tiers.
 */

const NAMES: Record<string, string> = { layla: "Layla", miya: "Miya", moskov: "Moskov", bruno: "Bruno", granger: "Granger", tigreal: "Tigreal" };
const nameOf = (slug: string) => NAMES[slug];

describe("community tier list tally", () => {
  it("gives tiers from the share of the lane's voters", () => {
    expect(tierOf(1)).toBe("S");
    expect(tierOf(0.4)).toBe("S");
    expect(tierOf(0.39)).toBe("A");
    expect(tierOf(0.25)).toBe("A");
    expect(tierOf(0.15)).toBe("B");
    expect(tierOf(0.08)).toBe("C");
    expect(tierOf(0.05)).toBe("D");
  });

  it("scores each hero against its lane's voters only", () => {
    const rows: VoteRow[] = [
      { discordUserId: "1", lane: "Gold", heroes: ["layla", "miya"] },
      { discordUserId: "2", lane: "Gold", heroes: ["layla", "moskov"] },
      { discordUserId: "3", lane: "Gold", heroes: ["layla"] },
      { discordUserId: "4", lane: "Gold", heroes: ["bruno"] },
      { discordUserId: "1", lane: "Roam", heroes: ["tigreal"] },
    ];
    for (let i = 5; i <= 12; i++) rows.push({ discordUserId: String(i), lane: "Gold", heroes: ["granger"] });
    const results = tallyTierVotes("2026-12", rows, nameOf);
    expect(results.voters).toBe(12);
    const gold = results.lanes.find((l) => l.lane === "Gold")!;
    expect(gold.voters).toBe(12);
    expect(gold.heroes.map((h) => [h.slug, h.votes, h.tier])).toEqual([
      ["granger", 8, "S"],
      ["layla", 3, "A"],
      ["bruno", 1, "C"],
      ["miya", 1, "C"],
      ["moskov", 1, "C"],
    ]);
    expect(gold.heroes[1]!.share).toBe(0.25);
    expect(results.lanes.find((l) => l.lane === "Roam")).toEqual({ lane: "Roam", voters: 1, heroes: [{ slug: "tigreal", name: "Tigreal", votes: 1, share: 1, tier: "S" }] });
    // Every lane is listed, in the game's order, even without votes.
    expect(results.lanes.map((l) => [l.lane, l.voters])).toEqual([["Gold", 12], ["Exp", 0], ["Mid", 0], ["Jungle", 0], ["Roam", 1]]);
  });

  it("counts a hero once per member, drops heroes no longer listed and members left with none", () => {
    const results = tallyTierVotes(
      "2026-12",
      [
        { discordUserId: "1", lane: "Gold", heroes: ["layla", "layla", "gone"] },
        { discordUserId: "2", lane: "Gold", heroes: ["gone"] },
      ],
      nameOf,
    );
    expect(results.voters).toBe(1);
    expect(results.lanes[0]).toEqual({ lane: "Gold", voters: 1, heroes: [{ slug: "layla", name: "Layla", votes: 1, share: 1, tier: "S" }] });
  });

  it("has no voters without votes", () => {
    const results = tallyTierVotes("2026-12", [], nameOf);
    expect(results.voters).toBe(0);
    expect(results.lanes.every((l) => l.heroes.length === 0)).toBe(true);
  });
});

describe("vote month", () => {
  it("is the Paris month, summer time included", () => {
    // 31 December 23:30 UTC is already January in Paris.
    expect(parisMonth(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01");
    expect(parisMonth(new Date("2026-12-31T22:59:00Z"))).toBe("2026-12");
    // 31 May 22:30 UTC is 1 June 00:30 in Paris (UTC+2).
    expect(parisMonth(new Date("2027-05-31T22:30:00Z"))).toBe("2027-06");
    expect(parisMonth(new Date("2027-05-31T21:59:00Z"))).toBe("2027-05");
  });

  it("reads YYYY-MM only", () => {
    expect(isMonth("2026-12")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
    expect(isMonth("2026-1")).toBe(false);
  });
});
