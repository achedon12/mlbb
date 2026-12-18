import { describe, expect, it } from "vitest";
import type { ProGame, ProMatch } from "@/lib/esports-players";
import { heroProUsage } from "@/lib/hero-pro";

const game = (winner: 1 | 2, a: string[], b: string[]): ProGame => ({ winner, duration: null, team1Side: null, picks: [a, b], bans: [[], []] });
const five = (first: string) => [first, "h2", "h3", "h4", "h5"];

const match = (over: Partial<ProMatch>, games: ProGame[]): ProMatch => ({
  tournament: "mpl",
  stage: "Week 1",
  date: "2026-10-01",
  teams: ["alpha", "beta"],
  score: null,
  winner: 1,
  mvp: null,
  lineups: [["p1", "p2", "p3", "p4", "p5"], ["q1", "q2", "q3", "q4", "q5"]],
  games,
  ...over,
});

describe("heroProUsage", () => {
  const matches = [
    match({}, [game(1, five("chou"), five("x")), game(2, five("x"), five("chou"))]),
    match({ date: "2026-10-05", teams: ["gamma", "alpha"] }, [game(2, ["y"], five("chou"))]),
    match({ date: null }, [game(1, five("chou"), five("x"))]),
    match({ tournament: "other" }, [game(1, five("chou"), five("x"))]),
  ];
  const usage = heroProUsage("chou", matches, new Set(["mpl"]));

  it("counts games and wins per team and per player, within the given tournaments", () => {
    expect(usage.teams).toEqual([
      { slug: "alpha", games: 3, wins: 3 },
      { slug: "beta", games: 1, wins: 1 },
    ]);
    // A player keeps the team of their last listed game.
    expect(usage.players).toEqual([
      { slug: "p1", team: "alpha", games: 2, wins: 2 },
      { slug: "q1", team: "alpha", games: 2, wins: 2 },
    ]);
  });

  it("names the player only when the draft is complete", () => {
    expect(usage.games.find((g) => g.date === "2026-10-05")).toMatchObject({ team: "alpha", opponent: "gamma", won: true, player: "q1" });
    const partial = heroProUsage("y", matches, new Set(["mpl"]));
    expect(partial.games).toEqual([{ tournament: "mpl", stage: "Week 1", date: "2026-10-05", team: "gamma", opponent: "alpha", won: false, player: null }]);
  });

  it("lists the newest games first, the later game of a match first, undated last", () => {
    expect(usage.games.map((g) => [g.date, g.team])).toEqual([
      ["2026-10-05", "alpha"],
      ["2026-10-01", "beta"],
      ["2026-10-01", "alpha"],
      [null, "alpha"],
    ]);
  });
});
