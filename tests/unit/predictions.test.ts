import { describe, expect, it } from "vitest";
import type { BracketMatch, Tournament } from "@/lib/esports";
import { liveMatches } from "@/lib/esports-live/plan";
import {
  bestOfGuess,
  candidates,
  dueDays,
  isLocked,
  localDay,
  oracles,
  rankPredictors,
  rerank,
  resultOf,
  score,
  seriesScores,
  shares,
  validChoice,
  type ScoredPrediction,
} from "@/lib/predictions/logic";
import { rankWeek, streakOf, weeklyPoints } from "@/lib/bot/weekly";
import type { SyncAnswer } from "@/lib/predictions/store";
import { syncAnswer, weeklyBoard } from "../../bot/src/site/predictions-schemas";

const match = (teams: [string | null, string | null], date: string | null, result?: [number, number]): BracketMatch => ({
  teams,
  placeholders: [null, null],
  score: result ?? null,
  winner: result ? (result[0] > result[1] ? 1 : 2) : null,
  date,
});

function tournament(swiss: BracketMatch[], final: BracketMatch[] = [], over: Partial<Tournament> = {}): Tournament {
  return {
    slug: "m8-world-championship",
    series: "m",
    number: 8,
    current: true,
    page: "M8 World Championship",
    name: "M8 World Championship",
    shortName: "M8",
    startDate: "2026-12-17",
    endDate: "2027-01-23",
    prizePool: null,
    teamCount: 16,
    city: null,
    country: null,
    patch: null,
    endPatch: null,
    sources: [],
    stages: [
      {
        title: "Swiss Stage",
        key: "swiss",
        page: "M8/Swiss",
        standings: [],
        brackets: [{ title: "Round 1 Matches", label: null, rounds: [{ title: null, label: null, number: null, matches: swiss }] }],
      },
      {
        title: "Knockout Stage",
        key: "ko",
        page: "M8/KO",
        standings: [],
        brackets: [{ title: null, label: null, rounds: [{ title: "Grand Final", label: { kind: "grandFinal" }, number: 1, matches: final }] }],
      },
    ],
    games: 0,
    matches: 0,
    lastMatch: null,
    nextMatch: null,
    champion: null,
    heroes: [],
    drafts: [],
    ...over,
  } as Tournament;
}

const NOW = new Date("2026-12-20T10:00:00Z");

describe("matches opened to predictions", () => {
  it("opens timed series with both teams, within the next day, not about to start", () => {
    const t = tournament([
      match(["ONIC", "Falcons"], "2026-12-20T12:00:00Z"),
      match(["RRQ", "Blacklist"], "2026-12-20T10:05:00Z"), // too close
      match(["Team Liquid", null], "2026-12-20T13:00:00Z"), // a team unknown
      match(["Fnatic", "Aurora"], "2026-12-21T11:00:00Z"), // more than a day ahead
      match(["SRG", "TLID"], "2026-12-20", undefined), // no time
      match(["Bigetron", "Geek"], "2026-12-20T09:00:00Z", [2, 1]), // over
    ]);
    const open = candidates(t, NOW);
    expect(open.map((c) => [c.teamA, c.teamB])).toEqual([["ONIC", "Falcons"]]);
    expect(open[0].startsAt.toISOString()).toBe("2026-12-20T12:00:00.000Z");
    expect(open[0].bestOf).toBe(3);
  });

  it("only for the international series", () => {
    const t = tournament([match(["ONIC", "Falcons"], "2026-12-20T12:00:00Z")], [], { series: "mpl-id" as Tournament["series"] });
    expect(candidates(t, NOW)).toEqual([]);
  });

  it("guesses the length of a series from the finished ones, else from the round", () => {
    const t = tournament([match(["A", "B"], "2026-12-19T10:00:00Z", [3, 1]), match(["C", "D"], "2026-12-20T12:00:00Z")], [match(["E", "F"], "2026-12-21T12:00:00Z")]);
    const all = liveMatches(t);
    expect(bestOfGuess(all[1], all)).toBe(5);
    expect(bestOfGuess(all[2], all)).toBe(7);
    const fresh = liveMatches(tournament([match(["C", "D"], "2026-12-20T12:00:00Z")]));
    expect(bestOfGuess(fresh[0], fresh)).toBe(3);
  });

  it("reads the result in the stored order of the teams", () => {
    const t = tournament([match(["ONIC", "Falcons"], "2026-12-20T12:00:00Z", [1, 2])]);
    const all = liveMatches(t);
    const key = all[0].key;
    expect(resultOf({ key, teamA: "ONIC", teamB: "Falcons" }, all)).toEqual({ winner: 2, scoreA: 1, scoreB: 2 });
    expect(resultOf({ key, teamA: "Falcons", teamB: "ONIC" }, all)).toEqual({ winner: 1, scoreA: 2, scoreB: 1 });
    expect(resultOf({ key: "other", teamA: "ONIC", teamB: "Falcons" }, all)).toBeNull();
  });
});

describe("locking", () => {
  const m = { startsAt: new Date("2026-12-20T12:00:00Z"), lockedAt: null, winner: null, void: false };
  it("is open until the start, closed from it", () => {
    expect(isLocked(m, new Date("2026-12-20T11:59:59Z"))).toBe(false);
    expect(isLocked(m, new Date("2026-12-20T12:00:00Z"))).toBe(true);
  });
  it("is closed once the post was closed or the result known", () => {
    expect(isLocked({ ...m, lockedAt: new Date() }, NOW)).toBe(true);
    expect(isLocked({ ...m, winner: 1 }, NOW)).toBe(true);
    expect(isLocked({ ...m, void: true }, NOW)).toBe(true);
  });
});

describe("scoring", () => {
  it("lists the series scores of a best of", () => {
    expect(seriesScores(3)).toEqual([[2, 0], [2, 1], [1, 2], [0, 2]]);
    expect(seriesScores(7)).toHaveLength(8);
    expect(seriesScores(1)).toEqual([[1, 0], [0, 1]]);
  });

  it("checks a prediction against the series", () => {
    expect(validChoice({ pick: 1, scoreA: null, scoreB: null }, 5)).toBe(true);
    expect(validChoice({ pick: 1, scoreA: 3, scoreB: 1 }, 5)).toBe(true);
    expect(validChoice({ pick: 2, scoreA: 3, scoreB: 1 }, 5)).toBe(false); // disagrees with the pick
    expect(validChoice({ pick: 1, scoreA: 2, scoreB: 1 }, 5)).toBe(false); // not a best-of-five score
    expect(validChoice({ pick: 1, scoreA: 2, scoreB: null }, 3)).toBe(false);
  });

  it("gives one point for the winner, two more for the exact score", () => {
    const result = { winner: 1 as const, scoreA: 3, scoreB: 2 };
    expect(score({ pick: 1, scoreA: null, scoreB: null }, result)).toEqual({ points: 1, correct: true, exact: false });
    expect(score({ pick: 1, scoreA: 3, scoreB: 2 }, result)).toEqual({ points: 3, correct: true, exact: true });
    expect(score({ pick: 1, scoreA: 3, scoreB: 0 }, result)).toEqual({ points: 1, correct: true, exact: false });
    expect(score({ pick: 2, scoreA: 2, scoreB: 3 }, result)).toEqual({ points: 0, correct: false, exact: false });
  });

  it("splits the members in whole percents adding up to 100", () => {
    expect(shares([1, 1, 2])).toEqual({ total: 3, a: 2, b: 1, percentA: 67, percentB: 33 });
    expect(shares([])).toEqual({ total: 0, a: 0, b: 0, percentA: 0, percentB: 0 });
  });
});

describe("predictions leaderboard", () => {
  const won = { winner: 1 as const, scoreA: 2, scoreB: 0 };
  const p = (id: string, pick: 1 | 2, exact = false, result: typeof won | null = won, name = `user${id}`, at = 0): ScoredPrediction => ({
    discordUserId: id,
    discordUserName: name,
    pick,
    scoreA: exact ? 2 : null,
    scoreB: exact ? 0 : null,
    updatedAt: new Date(at),
    result,
  });

  it("ranks by points, then exact scores, then right winners; equals share a rank", () => {
    const board = rankPredictors([
      p("300000000000000001", 1, true), // 3
      p("300000000000000002", 1), // 1
      p("300000000000000002", 1), // 2 in all
      p("300000000000000003", 1), // 1
      p("300000000000000004", 1), // 1
      p("300000000000000003", 1), // 2 in all
      p("300000000000000005", 2), // 0
      p("300000000000000006", 1, false, null), // unfinished: not counted
    ]);
    expect(board.map((s) => [s.discordUserId.slice(-1), s.points, s.rank])).toEqual([
      ["1", 3, 1],
      ["2", 2, 2],
      ["3", 2, 2],
      ["4", 1, 4],
      ["5", 0, 5],
    ]);
  });

  it("puts more exact scores first at equal points", () => {
    const board = rankPredictors([
      p("300000000000000009", 1, true), // 3, one exact
      p("300000000000000001", 1),
      p("300000000000000001", 1),
      p("300000000000000001", 1), // 3, no exact
    ]);
    expect(board.map((s) => [s.discordUserId.slice(-1), s.rank])).toEqual([["9", 1], ["1", 2]]);
  });

  it("shows the latest name", () => {
    const board = rankPredictors([p("300000000000000001", 1, false, won, "old", 1), p("300000000000000001", 1, false, won, "new", 2)]);
    expect(board[0].discordUserName).toBe("new");
  });

  it("crowns every predictor sharing the first place, never with zero points", () => {
    const tied = rankPredictors([p("300000000000000001", 1), p("300000000000000002", 1), p("300000000000000003", 2)]);
    expect(oracles(tied).map((s) => s.discordUserId.slice(-1))).toEqual(["1", "2"]);
    expect(oracles(rankPredictors([p("300000000000000003", 2)]))).toEqual([]);
  });

  it("ranks a server's own predictors again among themselves", () => {
    const board = rankPredictors([
      p("300000000000000001", 1, true), // 3
      p("300000000000000002", 1), // 1
      p("300000000000000003", 1), // 1
      p("300000000000000004", 2), // 0
    ]);
    const mine = rerank(board, new Set(["300000000000000002", "300000000000000003", "300000000000000004"]));
    expect(mine.map((s) => [s.discordUserId.slice(-1), s.rank])).toEqual([
      ["2", 1],
      ["3", 1],
      ["4", 3],
    ]);
    expect(oracles(mine).map((s) => s.discordUserId.slice(-1))).toEqual(["2", "3"]);
    expect(rerank(board, new Set())).toEqual([]);
  });
});

describe("match days", () => {
  const at = (iso: string, posted = true, resolved = true) => ({ startsAt: new Date(iso), posted, resolved });

  it("uses the official server's day", () => {
    expect(localDay(new Date("2026-12-20T23:30:00Z"))).toBe("2026-12-21");
    expect(localDay(new Date("2026-12-20T22:59:00Z"))).toBe("2026-12-20");
  });

  it("is due once every posted match of the day is settled and none is left in the tracker", () => {
    const now = new Date("2026-12-20T20:00:00Z");
    const stored = [at("2026-12-20T10:00:00Z"), at("2026-12-20T14:00:00Z")];
    expect(dueDays(stored, [], false, new Set(), now)).toEqual(["2026-12-20"]);
    expect(dueDays([...stored, at("2026-12-20T18:00:00Z", true, false)], [], false, new Set(), now)).toEqual([]);
    const later = liveMatches(tournament([match([null, null], "2026-12-20T19:00:00Z")]));
    expect(dueDays(stored, later, false, new Set(), now)).toEqual([]);
    expect(dueDays(stored, [], false, new Set(["2026-12-20"]), now)).toEqual([]);
  });

  it("leaves the last day to the Oracle post, and old days alone", () => {
    const stored = [at("2026-12-19T10:00:00Z"), at("2026-12-20T10:00:00Z")];
    expect(dueDays(stored, [], true, new Set(), new Date("2026-12-20T20:00:00Z"))).toEqual(["2026-12-19"]);
    expect(dueDays(stored, [], false, new Set(), new Date("2026-12-25T20:00:00Z"))).toEqual([]);
  });
});

describe("weekly champions", () => {
  const MONDAY = "2026-12-07";
  const row = (id: string, day: string, game: string, score: number, name = `user${id}`) => ({ discordUserId: id, discordUserName: name, day, game, score });

  it("counts points per game", () => {
    expect(weeklyPoints("mlbbdle-classic", 1)).toBe(10);
    expect(weeklyPoints("mlbbdle-skill", 4)).toBe(7);
    expect(weeklyPoints("mlbbdle-classic", 30)).toBe(3);
    expect(weeklyPoints("quiz", 4)).toBe(8);
    expect(weeklyPoints("quiz", 0)).toBe(1);
  });

  it("counts a streak back from the week's last day, or the one before", () => {
    expect(streakOf(new Set(["2026-12-11", "2026-12-12", "2026-12-13"]), "2026-12-13")).toBe(3);
    expect(streakOf(new Set(["2026-12-11", "2026-12-12"]), "2026-12-13")).toBe(2);
    expect(streakOf(new Set(["2026-12-11"]), "2026-12-13")).toBe(0);
  });

  it("ranks the week by points, then days played; equals share a rank; other weeks do not count", () => {
    const board = rankWeek(
      [
        row("1", "2026-12-07", "quiz", 5), // 10
        row("2", "2026-12-08", "mlbbdle-classic", 1), // 10, same days: tie with 1
        row("3", "2026-12-08", "quiz", 2),
        row("3", "2026-12-09", "quiz", 3), // 10 over two days: ahead
        row("4", "2026-12-06", "quiz", 5), // the week before: streak only
        row("4", "2026-12-13", "quiz", 1), // 2
        row("5", "2026-12-14", "quiz", 5), // the week after: nothing
      ],
      MONDAY,
    );
    expect(board.map((e) => [e.discordUserId, e.points, e.rank])).toEqual([
      ["3", 10, 1],
      ["1", 10, 2],
      ["2", 10, 2],
      ["4", 2, 4],
    ]);
    expect(board.find((e) => e.discordUserId === "4")?.streak).toBe(1);
  });

  it("counts earlier weeks in the streak", () => {
    const days = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];
    const board = rankWeek(days.map((d) => row("1", d, "mlbbdle-classic", 2)), MONDAY);
    expect(board[0]).toMatchObject({ points: 63, days: 7, plays: 7, streak: 10 });
  });
});

describe("what the bot reads", () => {
  it("parses the site's answers with the bot's own schemas", () => {
    const view = {
      id: 1,
      slug: "m8-world-championship",
      tournament: "M8 World Championship",
      url: "/esports/m8-world-championship",
      teamA: "ONIC",
      teamB: "Falcons",
      startsAt: "2026-12-20T12:00:00.000Z",
      bestOf: 5,
      stage: "Swiss Stage",
      round: null,
      channelId: "200000000000000001",
      messageId: "600000000000000001",
    };
    const board = rankPredictors([
      { discordUserId: "300000000000000001", discordUserName: "Ana", pick: 1, scoreA: 3, scoreB: 0, updatedAt: new Date(0), result: { winner: 1, scoreA: 3, scoreB: 0 } },
    ]);
    const G = "100000000000000001";
    const work = {
      guildId: G,
      channelId: "200000000000000001",
      post: [view],
      lock: [view],
      resolve: [{ ...view, result: { winner: 1 as const, scoreA: 3, scoreB: 0 }, void: false, shares: shares([1, 2]), correct: 1, exact: 1 }],
      days: [{ key: `predictions:day:${G}:m8:2026-12-20`, slug: "m8", tournament: "M8", url: "/esports/m8", day: "2026-12-20", entries: board }],
      oracle: [{ key: `predictions:oracle:${G}:m8`, slug: "m8", tournament: "M8", url: "/esports/m8", day: null, entries: board, winners: oracles(board) }],
    };
    const answer: SyncAnswer = { post: [], lock: [], resolve: [], days: [], oracle: [], guilds: [work] };
    expect(syncAnswer.parse(JSON.parse(JSON.stringify(answer)))).toEqual({ guilds: [work] });
    // A site from before: no per-server work, nothing done.
    expect(syncAnswer.parse({ post: [view], lock: [], resolve: [], days: [], oracle: [] })).toEqual({ guilds: [] });
    const week = { week: "2026-12-07", entries: rankWeek([{ discordUserId: "1", discordUserName: "a", day: "2026-12-07", game: "quiz", score: 3 }], "2026-12-07") };
    expect(weeklyBoard.parse(week)).toEqual(week);
  });
});
