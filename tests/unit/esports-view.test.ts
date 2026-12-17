import { describe, expect, it } from "vitest";
import type { Bracket, BracketMatch, Round } from "@/lib/esports";
import {
  currentIndex,
  isMatchList,
  layoutBracket,
  roundOrder,
  sectionOf,
  standingsFromMatches,
  swissListOf,
  swissRecords,
  swissRounds,
  swissTarget,
} from "@/lib/esports-view";

const match = (a: string | null, b: string | null, score: [number, number] | null = null, date: string | null = null): BracketMatch => ({
  teams: [a, b],
  placeholders: [null, null],
  score,
  winner: score ? (score[0] > score[1] ? 1 : score[1] > score[0] ? 2 : null) : null,
  date,
});
const tbd = (date: string | null = null) => match(null, null, [0, 0], date);
const round = (label: Round["label"], number: number, matches: BracketMatch[]): Round => ({ title: null, label, number, matches });

/** M7's knockout stage, as the source lists it: a double elimination bracket. */
const m7: Pick<Bracket, "rounds"> = {
  rounds: [
    round({ kind: "quarterfinal", side: "upper" }, 1, [
      match("Alter Ego", "ONIC", [2, 0], "2026-01-18T13:00:00Z"),
      match("Team Liquid PH", "Aurora Gaming PH", [1, 2], "2026-01-18T07:00:00Z"),
      match("Selangor Red Giants", "Yangon Galacticos", [2, 0], "2026-01-19T07:00:00Z"),
      match("Aurora Gaming", "Team Spirit", [2, 1], "2026-01-19T13:00:00Z"),
    ]),
    round({ kind: "semifinal", side: "upper" }, 2, [
      match("Alter Ego", "Aurora Gaming PH", [1, 3], "2026-01-21T13:10:00Z"),
      match("Selangor Red Giants", "Aurora Gaming", [3, 2], "2026-01-21T08:00:00Z"),
    ]),
    round({ kind: "final", side: "upper" }, 4, [match("Aurora Gaming PH", "Selangor Red Giants", [3, 2], "2026-01-22T12:30:00Z")]),
    round({ kind: "round", n: 1, side: "lower" }, 1, [
      match("ONIC", "Team Liquid PH", [1, 3], "2026-01-22T08:00:00Z"),
      match("Team Spirit", "Yangon Galacticos", [3, 0], "2026-01-22T04:00:00Z"),
    ]),
    round({ kind: "quarterfinal", side: "lower" }, 2, [
      match("Aurora Gaming", "Team Liquid PH", [1, 3], "2026-01-23T08:20:00Z"),
      match("Alter Ego", "Team Spirit", [3, 1], "2026-01-23T12:10:00Z"),
    ]),
    round({ kind: "semifinal", side: "lower" }, 3, [match("Team Liquid PH", "Alter Ego", [2, 3], "2026-01-24T08:00:00Z")]),
    round({ kind: "final", side: "lower" }, 4, [match("Selangor Red Giants", "Alter Ego", [1, 3], "2026-01-24T13:00:00Z")]),
    round({ kind: "grandFinal" }, 5, [match("Aurora Gaming PH", "Alter Ego", [4, 0], "2026-01-25T11:00:00Z")]),
  ],
};

/** The same shape before a single match is played (M8 today). */
const m8: Pick<Bracket, "rounds"> = {
  rounds: m7.rounds.map((r) => ({ ...r, matches: r.matches.map(() => tbd()) })),
};

const node = (layout: ReturnType<typeof layoutBracket>, round: number, m: number) =>
  layout.nodes.find((n) => n.round === round && n.match === m)!;

describe("sectionOf and isMatchList", () => {
  it("puts each round in its half of the bracket", () => {
    expect(sectionOf({ label: { kind: "semifinal", side: "upper" } })).toBe("upper");
    expect(sectionOf({ label: { kind: "semifinal" } })).toBe("upper");
    expect(sectionOf({ label: null })).toBe("upper");
    expect(sectionOf({ label: { kind: "final", side: "lower" } })).toBe("lower");
    expect(sectionOf({ label: { kind: "grandFinal" } })).toBe("final");
  });

  it("tells a list of matches (a week, a group) from a bracket", () => {
    expect(isMatchList({ title: "Week 1", label: { kind: "week", n: 1 }, rounds: [round(null, 1, [tbd()])] })).toBe(true);
    expect(isMatchList({ title: null, label: null, rounds: [round({ kind: "semifinal" }, 1, [tbd()])] })).toBe(false);
  });
});

describe("layoutBracket", () => {
  it("follows the source's round numbers for the columns", () => {
    const layout = layoutBracket(m7);
    expect(layout.columns).toBe(5);
    expect(node(layout, 2, 0).col).toBe(3); // upper final, beside the lower final
    expect(node(layout, 7, 0).col).toBe(4); // grand final, last
  });

  it("sends each winner to the match the results show them playing", () => {
    const layout = layoutBracket(m7);
    const next = (r: number, m: number) => {
      const n = node(layout, r, m);
      return n.next === null ? null : [layout.nodes[n.next].round, layout.nodes[n.next].match];
    };
    expect(next(0, 0)).toEqual([1, 0]); // Alter Ego → upper semifinal 1
    expect(next(0, 1)).toEqual([1, 0]); // Aurora Gaming PH → upper semifinal 1
    expect(next(0, 3)).toEqual([1, 1]);
    expect(next(1, 0)).toEqual([2, 0]);
    expect(next(2, 0)).toEqual([7, 0]); // upper final → grand final
    expect(next(3, 0)).toEqual([4, 0]); // lower round 1 → lower quarterfinal
    expect(next(6, 0)).toEqual([7, 0]); // lower final → grand final
    expect(next(7, 0)).toBeNull();
    expect(node(layout, 0, 0).nextFrom).toBe("result");
  });

  it("falls back on the bracket's shape before the matches are played", () => {
    const layout = layoutBracket(m8);
    const target = (r: number, m: number) => {
      const n = node(layout, r, m);
      return [layout.nodes[n.next!].round, layout.nodes[n.next!].match];
    };
    expect(target(0, 2)).toEqual([1, 1]); // four quarterfinals pair up into two semifinals
    expect(target(3, 1)).toEqual([4, 1]); // two lower matches feed two, one to one
    expect(target(5, 0)).toEqual([6, 0]);
    expect(target(2, 0)).toEqual([7, 0]);
    expect(node(layout, 0, 2).nextFrom).toBe("shape");
  });

  it("puts a match halfway between the two that feed it, the lower bracket under the upper one", () => {
    const layout = layoutBracket(m8);
    expect([0, 1, 2, 3].map((m) => node(layout, 0, m).y)).toEqual([0, 1, 2, 3]);
    expect(node(layout, 1, 0).y).toBe(0.5);
    expect(node(layout, 1, 1).y).toBe(2.5);
    expect(node(layout, 2, 0).y).toBe(1.5);
    expect(layout.lowerTop).toBeCloseTo(4.75);
    expect(node(layout, 3, 0).y).toBeCloseTo(4.75);
    expect(node(layout, 5, 0).y).toBeCloseTo(5.25);
    expect(node(layout, 7, 0).y).toBeCloseTo((1.5 + 5.25) / 2);
    expect(layout.rows).toBeCloseTo(6.75);
  });

  it("never stacks two matches of a column on each other", () => {
    for (const b of [m7, m8]) {
      const layout = layoutBracket(b);
      for (const a of layout.nodes) {
        for (const c of layout.nodes) {
          if (a !== c && a.col === c.col) expect(Math.abs(a.y - c.y)).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it("draws a single elimination bracket ending in a grand final", () => {
    const layout = layoutBracket({
      rounds: [round({ kind: "semifinal" }, 1, [tbd(), tbd()]), round({ kind: "grandFinal" }, 2, [tbd()])],
    });
    expect(layout.lowerTop).toBeNull();
    expect(layout.nodes.map((n) => n.next)).toEqual([2, 2, null]);
    expect(layout.nodes[2].y).toBe(0.5);
  });
});

describe("roundOrder", () => {
  it("reads the rounds by date, a lower round between two upper ones", () => {
    // Upper QF (18th), upper SF (21st), lower R1 (22nd 04:00), upper final (22nd 12:30)…
    expect(roundOrder(m7)).toEqual([0, 1, 3, 2, 4, 5, 6, 7]);
  });

  it("falls back on columns without dates", () => {
    expect(roundOrder(m8)).toEqual([0, 3, 1, 4, 5, 2, 6, 7]);
  });
});

describe("currentIndex", () => {
  const now = new Date("2026-12-17T10:00:00Z");

  it("opens on the first round with a match to come", () => {
    const rounds = [[match("A", "B", [2, 0], "2026-12-16T06:00:00Z")], [tbd("2026-12-18T06:00:00Z")], [tbd("2026-12-19T06:00:00Z")]];
    expect(currentIndex(rounds, now)).toBe(1);
  });

  it("keeps a match started this morning current until its result comes", () => {
    const rounds = [[tbd("2026-12-17T06:00:00Z")], [tbd("2026-12-18T06:00:00Z")]];
    expect(currentIndex(rounds, now)).toBe(0);
  });

  it("skips a match left undecided long ago", () => {
    const rounds = [[tbd("2026-11-01T06:00:00Z"), match("A", "B", [2, 1], "2026-11-01T08:00:00Z")], [tbd("2026-12-20T06:00:00Z")]];
    expect(currentIndex(rounds, now)).toBe(1);
  });

  it("opens on the last round once everything is played", () => {
    const rounds = [[match("A", "B", [2, 0], "2026-01-01")], [match("A", "C", [3, 1], "2026-01-02")]];
    expect(currentIndex(rounds, now)).toBe(1);
  });
});

describe("Swiss stage", () => {
  it("reads the round and the pool from the list's title", () => {
    expect(swissListOf({ title: "Round 3 High Matches", label: null })).toEqual({ n: 3, tier: "high" });
    expect(swissListOf({ title: "Round 1 Matches", label: { kind: "round", n: 1 } })).toEqual({ n: 1, tier: null });
    expect(swissListOf({ title: "Group A Matches", label: { kind: "group", letter: "A" } })).toBeNull();
  });

  it("knows the records of a 3-win Swiss", () => {
    expect(swissTarget(5)).toBe(3);
    expect(swissTarget(3)).toBe(2);
    expect(swissTarget(4)).toBeNull();
    expect(swissRecords(1, 3)).toEqual([[0, 0]]);
    expect(swissRecords(3, 3)).toEqual([[2, 0], [1, 1], [0, 2]]);
    expect(swissRecords(4, 3)).toEqual([[2, 1], [1, 2]]);
    expect(swissRecords(5, 3)).toEqual([[2, 2]]);
  });

  const list = (title: string, matches: BracketMatch[]) => ({ title, label: null, rounds: [round(null, 1, matches)] });

  it("labels each pool of M8's Swiss stage with its record before a match is played", () => {
    const { rounds, target } = swissRounds([
      list("Round 1 Matches", Array.from({ length: 8 }, () => tbd())),
      list("Round 2 Matches", Array.from({ length: 4 }, () => tbd())),
      list("Round 2 Matches", Array.from({ length: 4 }, () => tbd())),
      list("Round 3 High Matches", [tbd(), tbd()]),
      list("Round 3 Mid Matches", [tbd(), tbd(), tbd(), tbd()]),
      list("Round 3 Low Matches", [tbd(), tbd()]),
      list("Round 4 High Matches", [tbd(), tbd(), tbd()]),
      list("Round 4 Low Matches", [tbd(), tbd(), tbd()]),
      list("Round 5 Matches", [tbd(), tbd(), tbd()]),
    ]);
    expect(target).toBe(3);
    expect(rounds.map((r) => r.pools.map((p) => p.record))).toEqual([
      [[0, 0]],
      [[1, 0], [0, 1]],
      [[2, 0], [1, 1], [0, 2]],
      [[2, 1], [1, 2]],
      [[2, 2]],
    ]);
  });

  it("orders the pools High, Mid, Low whatever the source order", () => {
    const { rounds } = swissRounds([
      list("Round 1 Matches", [tbd()]),
      list("Round 2 Low Matches", [tbd()]),
      list("Round 2 High Matches", [tbd()]),
    ]);
    expect(rounds[1].pools.map((p) => p.tier)).toEqual(["high", "low"]);
  });

  it("takes a pool's record from the results when the teams are known", () => {
    const { rounds } = swissRounds([
      list("Round 1 Matches", [match("A", "B", [2, 0]), match("C", "D", [0, 2])]),
      // Listed losers first: the results, not the order, give the record.
      list("Round 2 Matches", [match("B", "C")]),
      list("Round 2 Matches", [match("A", "D")]),
    ]);
    expect(rounds[1].pools.map((p) => p.record)).toEqual([[0, 1], [1, 0]]);
  });
});

describe("standingsFromMatches", () => {
  it("ranks by series, then game differential, ties sharing a rank", () => {
    const rows = standingsFromMatches([
      match("EVOS", "RRQ", [2, 0]),
      match("ONIC", "Alter Ego", [2, 1]),
      match("RRQ", "Alter Ego", [2, 0]),
      match("EVOS", "ONIC", [0, 2]),
      match(null, null, [0, 0]),
    ]);
    expect(rows.map((r) => [r.rank, r.team, r.series, r.games])).toEqual([
      [1, "ONIC", [2, 0], [4, 1]],
      [2, "EVOS", [1, 1], [2, 2]],
      [2, "RRQ", [1, 1], [2, 2]],
      [4, "Alter Ego", [0, 2], [1, 4]],
    ]);
    expect(rows.every((r) => r.zone === null)).toBe(true);
  });

  it("lists the teams of a group before its first match, all level", () => {
    const rows = standingsFromMatches([match("A", "B", [0, 0]), match("C", "D")]);
    expect(rows.map((r) => [r.rank, r.team])).toEqual([[1, "A"], [1, "B"], [1, "C"], [1, "D"]]);
  });

  it("marks qualified and eliminated teams of a Swiss stage", () => {
    const won = (a: string, b: string) => match(a, b, [2, 0]);
    const rows = standingsFromMatches([won("A", "B"), won("A", "C"), won("A", "D"), won("C", "B"), won("D", "B"), won("C", "B")], 3);
    expect(rows.find((r) => r.team === "A")!.zone).toBe("up");
    expect(rows.find((r) => r.team === "B")!.zone).toBe("down");
    expect(rows.find((r) => r.team === "C")!.zone).toBeNull();
  });
});
