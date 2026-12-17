import { describe, expect, it } from "vitest";
import { PAYLOADS } from "../../bot/src/site/schemas";
import { stripOf } from "@/lib/esports-live/banner";
import {
  backoff,
  COLD_EVERY_MS,
  expired,
  HOT_EVERY_MS,
  isRunning,
  liveMatches,
  mergeLive,
  nextReadIn,
  planAnnouncements,
  type Announced,
} from "@/lib/esports-live/plan";
import { readTournament, type LiquipediaClient } from "@/lib/esports-live/refresh";
import { liveEnabled } from "@/lib/esports-live/switch";
import type { BracketMatch, Tournament } from "@/lib/esports";

// ─────────────────────────────────────────────────────────────
// Fixtures
// ─────────────────────────────────────────────────────────────

const match = (teams: [string | null, string | null], date: string | null, result?: [number, number]): BracketMatch => ({
  teams,
  placeholders: [null, null],
  score: result ?? [0, 0],
  winner: result ? (result[0] > result[1] ? 1 : 2) : null,
  date,
});

function tournament(over: Partial<Tournament> = {}, matches: BracketMatch[] = [], final: BracketMatch[] = []): Tournament {
  return {
    slug: "m8-world-championship",
    series: "m",
    number: 8,
    current: false,
    page: "M8 World Championship",
    name: "M8 World Championship",
    shortName: "M8",
    startDate: "2026-12-17",
    endDate: "2027-01-23",
    prizePool: null,
    teamCount: 23,
    city: "Istanbul",
    country: "TR",
    patch: null,
    endPatch: null,
    sources: [{ title: "M8 World Championship", url: "https://liquipedia.net/x", revision: "2026-12-16T13:35:31Z" }],
    stages: [
      {
        title: "Wildcard",
        key: "wildcard",
        page: "M8 World Championship/Wildcard",
        standings: [],
        brackets: [
          { title: "Group A Matches", label: { kind: "group", letter: "A" }, rounds: [{ title: null, label: null, number: null, matches }] },
          ...(final.length
            ? [{ title: null, label: null, rounds: [{ title: "Grand Final", label: { kind: "grandFinal" as const }, number: 2, matches: final }] }]
            : []),
        ],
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
  };
}

const at = (iso: string) => new Date(iso);

// ─────────────────────────────────────────────────────────────
// When to read
// ─────────────────────────────────────────────────────────────

describe("live esports: when to read", () => {
  it("names every match by its stage, round and teams, the source's words kept", () => {
    const [m] = liveMatches(tournament({}, [match(["SP", "TEC"], "2026-12-17T06:10:00Z")]));
    expect(m).toMatchObject({ stage: "Wildcard", round: "Group A", key: "M8 World Championship/Wildcard|Group A|SP|TEC" });
  });

  it("runs from the day before the start to two days after the end, and stops once crowned", () => {
    const t = tournament();
    expect(isRunning(t, at("2026-12-15T12:00:00Z"))).toBe(false);
    expect(isRunning(t, at("2026-12-16T12:00:00Z"))).toBe(true);
    expect(isRunning(t, at("2027-01-25T12:00:00Z"))).toBe(true);
    expect(isRunning(t, at("2027-01-26T12:00:00Z"))).toBe(false);
    const crowned = { ...t, champion: "ONIC", lastMatch: "2027-01-23T12:00:00Z" };
    expect(isRunning(crowned, at("2027-01-23T18:00:00Z"))).toBe(true);
    expect(isRunning(crowned, at("2027-01-24T00:00:00Z"))).toBe(false);
    // A start known to the month only: no live read.
    expect(isRunning({ ...t, startDate: "2026-12" }, at("2026-12-17T12:00:00Z"))).toBe(false);
  });

  it("reads every half hour around a match, every six hours between match days", () => {
    const t = tournament({}, [match(["SP", "TEC"], "2026-12-17T06:10:00Z"), match(["A", "B"], "2026-12-18T06:10:00Z")]);
    expect(nextReadIn(t, at("2026-12-17T04:00:00Z"))).toBe(HOT_EVERY_MS);
    expect(nextReadIn(t, at("2026-12-17T12:00:00Z"))).toBe(HOT_EVERY_MS); // under way, no winner yet
    // Played: the next read lands three hours before the next match, six hours at most.
    const played = tournament({}, [match(["SP", "TEC"], "2026-12-17T06:10:00Z", [2, 1]), match(["A", "B"], "2026-12-18T06:10:00Z")]);
    expect(nextReadIn(played, at("2026-12-17T12:00:00Z"))).toBe(COLD_EVERY_MS);
    expect(nextReadIn(played, at("2026-12-17T23:10:00Z"))).toBe(4 * 3_600_000);
    expect(nextReadIn(tournament(), at("2026-12-17T12:00:00Z"))).toBe(COLD_EVERY_MS);
  });

  it("backs off after failures, doubling up to six hours", () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => backoff(n) / 60_000)).toEqual([30, 60, 120, 240, 360, 360]);
  });

  it("is switched off without a database, during the build, or by ESPORTS_LIVE", () => {
    expect(liveEnabled({ DATABASE_URL: "postgres://x" })).toBe(true);
    expect(liveEnabled({})).toBe(false);
    expect(liveEnabled({ DATABASE_URL: "postgres://x", NEXT_PHASE: "phase-production-build" })).toBe(false);
    for (const off of ["off", "0", "false", "NO"]) expect(liveEnabled({ DATABASE_URL: "postgres://x", ESPORTS_LIVE: off })).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// What the pages show
// ─────────────────────────────────────────────────────────────

describe("live esports: what the pages show", () => {
  it("lays a newer live read over the built entry, keeps the built one otherwise", () => {
    const baked = tournament({ current: true });
    const live = tournament({ current: false, games: 12 });
    const newer = mergeLive([baked], [{ slug: baked.slug, tournament: live, sourceAt: at("2026-12-17T08:00:00Z") }])[0];
    expect(newer.games).toBe(12);
    expect(newer.current).toBe(true);
    const older = mergeLive([baked], [{ slug: baked.slug, tournament: live, sourceAt: at("2026-12-16T13:35:31Z") }])[0];
    expect(older).toBe(baked);
    expect(mergeLive([baked], [{ slug: baked.slug, tournament: null, sourceAt: null }])[0]).toBe(baked);
  });

  it("shows the match under way, else the next one, else the latest result, only within the dates", () => {
    const t = tournament({}, [
      match(["SP", "TEC"], "2026-12-17T06:10:00Z", [1, 0]),
      match(["ONIC", "TLPH"], "2026-12-17T08:10:00Z"),
      match(["A", null], "2026-12-17T10:10:00Z"),
    ]);
    expect(stripOf([t], at("2026-12-17T08:30:00Z"))).toMatchObject({ state: "live", match: { teams: ["ONIC", "TLPH"] } });
    expect(stripOf([t], at("2026-12-17T07:00:00Z"))).toMatchObject({ state: "next", match: { teams: ["ONIC", "TLPH"] } });
    const done = tournament({}, [match(["SP", "TEC"], "2026-12-17T06:10:00Z", [1, 0])]);
    expect(stripOf([done], at("2026-12-17T09:00:00Z"))).toMatchObject({ state: "result", match: { score: [1, 0] } });
    expect(stripOf([t], at("2026-12-16T12:00:00Z"))).toBeNull();
    expect(stripOf([t], at("2027-01-24T12:00:00Z"))).toBeNull();
    expect(stripOf([{ ...t, champion: "SP" }], at("2026-12-17T09:00:00Z"))).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// What the bot announces
// ─────────────────────────────────────────────────────────────

describe("live esports: what the bot announces", () => {
  const day = tournament({}, [
    match(["SP", "TEC"], "2026-12-17T06:10:00Z"),
    match(["ONIC", "TLPH"], "2026-12-17T08:10:00Z"),
    match(["A", "B"], "2026-12-17T11:00:00Z"),
    match([null, null], "2026-12-17T09:00:00Z"),
  ]);

  it("reminds once, an hour ahead, of every known match of the session", () => {
    expect(planAnnouncements(day, {}, at("2026-12-17T04:30:00Z")).candidates).toEqual([]);
    const first = planAnnouncements(day, {}, at("2026-12-17T05:15:00Z"));
    expect(first.candidates).toHaveLength(1);
    const [c] = first.candidates;
    expect(c.key).toBe("m8-world-championship:reminder:2026-12-17T06:10:00Z");
    expect(c.payload.matches.map((m) => m.teams.join("-"))).toEqual(["SP-TEC", "ONIC-TLPH"]);
    expect(c.payload.expiresAt).toBe("2026-12-17T06:10:00Z");
    // Half an hour later: the session is already announced.
    expect(planAnnouncements(day, first.announced, at("2026-12-17T05:45:00Z")).candidates).toEqual([]);
    // The next session gets its own.
    const later = planAnnouncements(day, first.announced, at("2026-12-17T10:30:00Z"));
    expect(later.candidates.map((x) => x.payload.matches.map((m) => m.teams.join("-")))).toEqual([["A-B"]]);
  });

  it("skips a session whose first match already started", () => {
    const late = planAnnouncements(day, {}, at("2026-12-17T06:30:00Z"));
    expect(late.candidates).toEqual([]);
    expect(late.announced.remindedUntil).toBe("2026-12-17T10:10:00.000Z");
  });

  it("posts the series finished since the last read, once; old ones without a post", () => {
    const before: Announced = { remindedUntil: "2026-12-18T00:00:00Z", results: [] };
    const t = tournament({}, [
      match(["OLD", "ONE"], "2026-12-16T06:10:00Z", [2, 0]),
      match(["SP", "TEC"], "2026-12-17T06:10:00Z", [0, 2]),
    ]);
    const now = at("2026-12-17T07:00:00Z");
    const first = planAnnouncements(t, before, now);
    expect(first.candidates).toHaveLength(1);
    expect(first.candidates[0].payload).toMatchObject({ kind: "results", matches: [{ teams: ["SP", "TEC"], score: [0, 2], winner: 2, stage: "Wildcard", round: "Group A" }] });
    expect(first.announced.results).toHaveLength(2);
    expect(planAnnouncements(t, first.announced, now).candidates).toEqual([]);
  });

  it("leaves the grand final to the champion post, and the leagues alone", () => {
    const final = [match(["ONIC", "TLPH"], "2027-01-23T12:00:00Z", [4, 2])];
    const crowned = tournament({ champion: "ONIC" }, [], final);
    const plan = planAnnouncements(crowned, { remindedUntil: "2027-02-01T00:00:00Z" }, at("2027-01-23T16:00:00Z"));
    expect(plan.candidates).toEqual([]);
    expect(plan.announced.results).toHaveLength(1);
    const league = tournament({ series: "mpl" }, [match(["A", "B"], "2026-12-17T06:10:00Z")]);
    expect(planAnnouncements(league, {}, at("2026-12-17T05:15:00Z")).candidates).toEqual([]);
  });

  it("sends payloads the bot accepts, and lets a reminder expire", () => {
    const { candidates } = planAnnouncements(day, {}, at("2026-12-17T05:15:00Z"));
    const parsed = PAYLOADS.esports.safeParse(candidates[0].payload);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.kind).toBe("reminder");
    expect(expired(candidates[0].payload, at("2026-12-17T06:00:00Z"))).toBe(false);
    expect(expired(candidates[0].payload, at("2026-12-17T06:11:00Z"))).toBe(true);
    expect(expired({ slug: "x" }, at("2030-01-01T00:00:00Z"))).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// Reading Liquipedia
// ─────────────────────────────────────────────────────────────

describe("live esports: a read", () => {
  const main = `{{Infobox league
|name=M8 World Championship
|sdate=2026-12-17 |edate=2027-01-23
|team_number=23
}}`;
  const wildcard = (score: string) => `{{Matchlist|id=W|title=Group A Matches
|M1={{Match|bestof=3
  |opponent1={{TeamOpponent|sp|score=${score}}}
  |opponent2={{TeamOpponent|tec}}
  |date=December 17, 2026 - 09:10 {{abbr/TRT}}
}}
}}`;

  function fake(pages: Record<string, { revid: number; text: string }>) {
    const calls: string[] = [];
    const client: LiquipediaClient = {
      chunks: (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size)),
      api: async (p) => {
        calls.push(p.action === "query" ? `list:${p.apprefix}` : p.action);
        if (p.action === "query") return { query: { allpages: [{ title: "M8 World Championship/Wildcard" }, { title: "M8 World Championship/Wildcard/Notes" }] } };
        if (p.action === "expandtemplates") return { expandtemplates: { wikitext: p.text.split("\n").map((l: string) => (l.includes("|1=sp}") ? "Saigon Phantom" : "Titan Esports Club AR")).join("\n") } };
        throw new Error(`unexpected ${p.action}`);
      },
      revisions: async (titles) => {
        calls.push("revisions");
        return new Map(titles.map((t) => [t, pages[t] ? { title: t, revid: pages[t].revid, timestamp: `2026-12-17T0${pages[t].revid}:00:00Z` } : null]));
      },
      contents: async (titles) => {
        calls.push(`contents:${titles.length}`);
        return new Map(titles.map((t) => [t, { revid: pages[t].revid, timestamp: `2026-12-17T0${pages[t].revid}:00:00Z`, text: pages[t].text }]));
      },
    };
    return { client, calls };
  }

  const base = { page: "M8 World Championship", current: false };
  const heroes = [{ slug: "atlas", name: "Atlas" }];
  const now = at("2026-12-17T07:00:00Z");

  it("builds the tournament the way the daily sync does, then only asks what changed", async () => {
    const pages = {
      "M8 World Championship": { revid: 1, text: main },
      "M8 World Championship/Wildcard": { revid: 2, text: wildcard("") },
      "Module:HeroNames": { revid: 3, text: "return { ['atl'] = 'Atlas' }" },
    };
    const one = fake(pages);
    const first = await readTournament(one.client, base, {}, heroes, now);
    expect(one.calls).toEqual(["list:M8 World Championship/", "revisions", "contents:3", "expandtemplates"]);
    expect(first.changed).toBe(true);
    expect(first.tournament).toMatchObject({ slug: "m8-world-championship", startDate: "2026-12-17", teamCount: 23 });
    expect(first.tournament.stages[0].brackets[0].rounds[0].matches[0]).toMatchObject({
      teams: ["Saigon Phantom", "Titan Esports Club AR"],
      date: "2026-12-17T06:10:00Z",
      winner: null,
    });
    expect(first.cache.teams).toEqual({ sp: "Saigon Phantom", tec: "Titan Esports Club AR" });

    // Nothing changed: a single request.
    const two = fake(pages);
    const quiet = await readTournament(two.client, base, first.cache, heroes, now);
    expect(two.calls).toEqual(["revisions"]);
    expect(quiet.changed).toBe(false);
    expect(quiet.tournament).toEqual(first.tournament);

    // A result entered: that page only.
    const three = fake({ ...pages, "M8 World Championship/Wildcard": { revid: 5, text: wildcard("W") } });
    const result = await readTournament(three.client, base, quiet.cache, heroes, now);
    expect(three.calls).toEqual(["revisions", "contents:1"]);
    expect(result.tournament.stages[0].brackets[0].rounds[0].matches[0].winner).toBe(1);
    expect(result.tournament.sources.map((s) => s.revision)).toContain("2026-12-17T05:00:00Z");
  });

  it("fails loudly when the main page is gone, for the caller to back off", async () => {
    const { client } = fake({});
    await expect(readTournament(client, base, {}, heroes, now)).rejects.toThrow(/infobox/);
  });
});
