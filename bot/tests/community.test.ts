import { describe, expect, it } from "vitest";
import { commandMap, COMMANDS, COMPONENTS, SUPPORT_COMMANDS } from "../src/commands/index.js";
import { lockedPost, matchPost, parseChoice, resolvedPost, seriesScores, teamCustomId, voteReply } from "../src/community/predictions.js";
import { applyRotation, ensureRole, type DiscordRole, type RoleApi } from "../src/community/roles.js";
import { champions, dueWeek, parisTime, rotation, weeklyPost } from "../src/community/weekly.js";
import { makeView } from "../src/embeds/common.js";
import { DISCORD_LOCALES, LOCALES } from "../src/i18n/index.js";
import { CommunityEvents, type MessageApi } from "../src/managers/community-events.js";
import type { PredictionsApi, MatchView, ResolveTask, SyncAnswer, WeeklyEntry } from "../src/site/predictions.js";
import { DEFAULT_SETTINGS } from "../src/site/schemas.js";

const view = makeView("fr", "https://mlbbdex.com", "test");
const GUILD = "100000000000000001";
const CHANNEL = "200000000000000001";

const match = (over: Partial<MatchView> = {}): MatchView => ({
  id: 7,
  slug: "m8-world-championship",
  tournament: "M8 World Championship",
  url: "/esports/m8-world-championship",
  teamA: "ONIC",
  teamB: "Team Falcons",
  startsAt: "2026-12-20T12:00:00.000Z",
  bestOf: 5,
  stage: "Swiss Stage",
  round: "Round 1",
  channelId: null,
  messageId: null,
  ...over,
});

describe("prediction choices", () => {
  it("reads a team click and a score picked", () => {
    expect(parseChoice(["7", "1"])).toEqual({ id: 7, pick: 1, scoreA: null, scoreB: null });
    expect(parseChoice(["7", "2"])).toEqual({ id: 7, pick: 2, scoreA: null, scoreB: null });
    expect(parseChoice(["7", "score"], ["1-3"])).toEqual({ id: 7, pick: 2, scoreA: 1, scoreB: 3 });
    expect(parseChoice(["7", "score"], ["3-0"])).toEqual({ id: 7, pick: 1, scoreA: 3, scoreB: 0 });
  });

  it("refuses anything else", () => {
    expect(parseChoice(["x", "1"])).toBeNull();
    expect(parseChoice(["0", "1"])).toBeNull();
    expect(parseChoice(["7", "3"])).toBeNull();
    expect(parseChoice(["7", "score"], ["2-2"])).toBeNull();
    expect(parseChoice(["7", "score"], ["ab"])).toBeNull();
    expect(parseChoice(["7", "score"], [])).toBeNull();
  });

  it("lists the series scores of a best of", () => {
    expect(seriesScores(3)).toEqual([[2, 0], [2, 1], [1, 2], [0, 2]]);
    expect(seriesScores(5)).toHaveLength(6);
  });
});

describe("prediction posts", () => {
  it("asks who wins, with a button per team and the exact scores", () => {
    const post = matchPost(view, match());
    const [teams, scores] = post.components as { components: { custom_id?: string; label?: string; options?: { value: string; label: string }[] }[] }[];
    expect(teams!.components.map((c) => c.custom_id)).toEqual(["predict:7:1", "predict:7:2"]);
    expect(teams!.components.map((c) => c.label)).toEqual(["ONIC", "Team Falcons"]);
    expect(scores!.components[0]!.custom_id).toBe("predict:7:score");
    expect(scores!.components[0]!.options!.map((o) => o.value)).toEqual(["3-0", "3-1", "3-2", "2-3", "1-3", "0-3"]);
    expect(scores!.components[0]!.options![4]!.label).toBe("Team Falcons gagne 3-1");
    expect(post.embeds![0]!.title).toBe("Qui gagne ? ONIC contre Team Falcons");
    expect(post.embeds![0]!.description).toContain("<t:1797768000:R>");
    expect(post.allowed_mentions).toEqual({ parse: [] });
  });

  it("drops the buttons once closed or settled", () => {
    expect(lockedPost(view, match()).components).toEqual([]);
    const task: ResolveTask = {
      ...match(),
      result: { winner: 2, scoreA: 1, scoreB: 3 },
      void: false,
      shares: { total: 4, a: 1, b: 3, percentA: 25, percentB: 75 },
      correct: 3,
      exact: 1,
    };
    const settled = resolvedPost(view, task);
    expect(settled.components).toEqual([]);
    expect(settled.embeds![0]!.description).toContain("**Team Falcons** gagne 3-1");
    expect(settled.embeds![0]!.description).toContain("ONIC 25% · Team Falcons 75%");
    expect(settled.embeds![0]!.description).toContain("3 bons pronostics, dont 1 au score exact");
    const off = resolvedPost(view, { ...task, result: null, void: true, shares: { total: 0, a: 0, b: 0, percentA: 0, percentB: 0 } });
    expect(off.embeds![0]!.description).toContain("Match annulé");
  });

  it("confirms a prediction with the score, winner first", () => {
    expect(voteReply(view, { pick: 2, scoreA: 1, scoreB: 3 }, "ONIC", "Falcons", "2026-12-20T12:00:00.000Z")).toContain("**Falcons** gagne **3-1**");
    expect(voteReply(view, { pick: 1, scoreA: null, scoreB: null }, "ONIC", "Falcons", "2026-12-20T12:00:00.000Z")).toContain("**ONIC**");
  });
});

describe("weekly champions", () => {
  it("is due from Monday 9:00 to Tuesday night in Paris, for the week before", () => {
    // Monday 14 December 2026: 8:59 and 9:00 in Paris (UTC+1).
    expect(dueWeek(Date.parse("2026-12-14T07:59:00Z"))).toBeNull();
    expect(dueWeek(Date.parse("2026-12-14T08:00:00Z"))).toBe("2026-12-07");
    // Tuesday still (a bot down on Monday catches up), not later in the week.
    expect(dueWeek(Date.parse("2026-12-15T22:00:00Z"))).toBe("2026-12-07");
    expect(dueWeek(Date.parse("2026-12-16T08:00:00Z"))).toBeNull();
    expect(dueWeek(Date.parse("2026-12-20T22:30:00Z"))).toBeNull();
    // Sunday 23:30 UTC is already Monday in Paris, before nine.
    expect(dueWeek(Date.parse("2026-12-20T23:30:00Z"))).toBeNull();
    // Summer time (UTC+2).
    expect(parisTime(Date.parse("2027-06-07T07:00:00Z"))).toEqual({ day: "2027-06-07", weekday: 1, hour: 9 });
    expect(dueWeek(Date.parse("2027-06-07T07:00:00Z"))).toBe("2027-05-31");
  });

  const entry = (id: string, rank: number, points: number): WeeklyEntry => ({ rank, discordUserId: id, discordUserName: `user${id}`, points, days: 3, plays: 3, streak: 0 });

  it("crowns the podium, ties at the third place included, five at most, never without points", () => {
    expect(champions([entry("a", 1, 30), entry("b", 2, 20), entry("c", 3, 10), entry("d", 3, 10), entry("e", 5, 5)]).map((e) => e.discordUserId)).toEqual(["a", "b", "c", "d"]);
    const crowd = ["a", "b", "c", "d", "e", "f", "g"].map((id) => entry(id, 1, 10));
    expect(champions(crowd)).toHaveLength(5);
    expect(champions([entry("a", 1, 0)])).toEqual([]);
  });

  it("moves the role from last week's holders to the new champions", () => {
    expect(rotation(["a", "b", "c"], ["b", "d"])).toEqual({ add: ["d"], remove: ["a", "c"], keep: ["b"] });
    expect(rotation([], ["a"])).toEqual({ add: ["a"], remove: [], keep: [] });
    expect(rotation(["a"], [])).toEqual({ add: [], remove: ["a"], keep: [] });
  });

  it("shows streaks and the champions without pinging", () => {
    const post = weeklyPost(view, "2026-12-07", [{ ...entry("300000000000000001", 1, 40), streak: 9 }], [entry("300000000000000001", 1, 40)], { name: "Champion de la semaine", id: "400000000000000001" });
    expect(post.embeds![0]!.description).toContain("<@300000000000000001>");
    expect(post.embeds![0]!.description).toContain("<@&400000000000000001>");
    expect(post.embeds![0]!.description).toContain("🔥 9 jours d'affilée");
    expect(post.embeds![0]!.title).toContain("lundi 7 décembre");
    expect(post.allowed_mentions).toEqual({ parse: [] });
  });
});

// ─────────────────────────────────────────────────────────────
// Roles
// ─────────────────────────────────────────────────────────────

const discordError = (status: number, code: number) => Object.assign(new Error("Discord"), { status, code, rawError: {} });

function fakeRoles(roles: DiscordRole[] = [], fail: Partial<Record<keyof RoleApi, unknown>> = {}) {
  const calls: string[] = [];
  const api: RoleApi = {
    async list() {
      if (fail.list) throw fail.list;
      return roles;
    },
    async create(_g, role) {
      if (fail.create) throw fail.create;
      calls.push(`create ${role.name}`);
      const made = { id: "500000000000000009", name: role.name, position: 1 };
      roles.push(made);
      return made;
    },
    async botTop() {
      return 10;
    },
    async move(_g, roleId, position) {
      calls.push(`move ${roleId} ${position}`);
    },
    async add(_g, userId) {
      if (typeof fail.add === "function") (fail.add as (id: string) => void)(userId);
      calls.push(`add ${userId}`);
    },
    async remove(_g, userId) {
      if (typeof fail.remove === "function") (fail.remove as (id: string) => void)(userId);
      calls.push(`remove ${userId}`);
    },
  };
  return { api, calls, roles };
}

describe("community roles", () => {
  it("uses the role remembered, else one of the same name, else creates it under the bot's own", async () => {
    const remembered = fakeRoles([{ id: "500000000000000001", name: "Renamed", position: 3 }]);
    expect(await ensureRole(remembered.api, GUILD, "500000000000000001", { name: "Champion", color: 1 }, "r")).toEqual({ id: "500000000000000001", created: false });
    const named = fakeRoles([{ id: "500000000000000002", name: "Champion", position: 3 }]);
    expect(await ensureRole(named.api, GUILD, "500000000000000001", { name: "Champion", color: 1 }, "r")).toEqual({ id: "500000000000000002", created: false });
    const none = fakeRoles();
    expect(await ensureRole(none.api, GUILD, null, { name: "Champion", color: 1 }, "r")).toEqual({ id: "500000000000000009", created: true });
    expect(none.calls).toEqual(["create Champion", "move 500000000000000009 9"]);
  });

  it("gives up quietly without Manage Roles", async () => {
    const denied = fakeRoles([], { create: discordError(403, 50013) });
    expect(await ensureRole(denied.api, GUILD, null, { name: "Champion", color: 1 }, "r")).toBeNull();
  });

  it("rotates, keeping track of what failed; a member gone counts as done", async () => {
    const { api, calls } = fakeRoles([], {
      remove: (id: string) => {
        if (id === "gone") throw discordError(404, 10007);
        if (id === "stuck") throw discordError(403, 50013);
      },
      add: (id: string) => {
        if (id === "above") throw discordError(403, 50013);
      },
    });
    const result = await applyRotation(api, GUILD, "500000000000000001", { add: ["new", "above"], remove: ["old", "gone", "stuck"], keep: ["kept"] }, "r");
    expect(calls).toEqual(["remove old", "add new"]);
    expect(result).toEqual({ holders: ["kept", "stuck", "new"], failed: 2 });
  });
});

// ─────────────────────────────────────────────────────────────
// The manager, against fakes
// ─────────────────────────────────────────────────────────────

const EMPTY: SyncAnswer = { post: [], lock: [], resolve: [], days: [], oracle: [] };

function setup(sync: SyncAnswer, opts: { now?: number; weekly?: WeeklyEntry[] } = {}) {
  const records = new Map<string, { status: string; data: Record<string, unknown> }>();
  const marks: unknown[] = [];
  const posted: { channelId: string; body: unknown }[] = [];
  const edited: string[] = [];
  let found: string | null = null;
  const api = {
    syncPredictions: async () => sync,
    markMatch: async (id: number, change: unknown) => marks.push({ id, ...(change as object) }),
    vote: async () => ({ status: "locked" as const }),
    predictionBoard: async () => ({ slug: null, tournament: null, url: null, entries: [], me: null, predictors: 0 }),
    record: async (key: string) => {
      const r = records.get(key);
      return r ? { key, ...r } : null;
    },
    claim: async (key: string) => {
      if (records.has(key)) return false;
      records.set(key, { status: "pending", data: {} });
      return true;
    },
    done: async (key: string, data: Record<string, unknown> = {}) => records.set(key, { status: "done", data }),
    release: async (key: string) => records.delete(key),
    weekly: async (_g: string, week: string) => ({ week, entries: opts.weekly ?? [] }),
  } as unknown as PredictionsApi;
  const messages: MessageApi = {
    async post(channelId, body) {
      posted.push({ channelId, body });
      return { id: `60000000000000000${posted.length}` };
    },
    async edit(_c, messageId) {
      edited.push(messageId);
    },
    async findByCustomId() {
      return found;
    },
  };
  const roles = fakeRoles();
  const settings = { ...DEFAULT_SETTINGS, locale: "fr" as const, dailyMlbbdleChannelId: CHANNEL, announcements: { ...DEFAULT_SETTINGS.announcements, esports: { channelId: CHANNEL, roleId: null, failing: false } } };
  const manager = new CommunityEvents({
    guildId: GUILD,
    api,
    messages,
    roles: roles.api,
    settings: async () => settings,
    ownsChannel: async (id) => id === CHANNEL,
    siteUrl: "https://mlbbdex.com",
    now: () => opts.now ?? Date.parse("2026-12-17T12:00:00Z"),
  });
  return { manager, records, marks, posted, edited, roles, setFound: (id: string | null) => (found = id) };
}

describe("community manager", () => {
  it("posts a match once, and records a post found after a restart instead of posting again", async () => {
    const s = setup({ ...EMPTY, post: [match()] });
    await s.manager.predictions();
    expect(s.posted).toHaveLength(1);
    expect(s.marks).toEqual([{ id: 7, posted: { channelId: CHANNEL, messageId: "600000000000000001" } }]);
    s.setFound("600000000000000042");
    await s.manager.predictions();
    expect(s.posted).toHaveLength(1);
    expect(s.marks[1]).toEqual({ id: 7, posted: { channelId: CHANNEL, messageId: "600000000000000042" } });
  });

  it("closes and settles posts where they are", async () => {
    const posted = match({ channelId: CHANNEL, messageId: "600000000000000001" });
    const s = setup({
      ...EMPTY,
      lock: [posted],
      resolve: [{ ...posted, id: 8, messageId: "600000000000000002", result: { winner: 1, scoreA: 3, scoreB: 0 }, void: false, shares: { total: 0, a: 0, b: 0, percentA: 0, percentB: 0 }, correct: 0, exact: 0 }],
    });
    await s.manager.predictions();
    expect(s.edited).toEqual(["600000000000000001", "600000000000000002"]);
    expect(s.marks).toEqual([{ id: 7, locked: true }, { id: 8, resolved: true }]);
  });

  it("posts a match day's leaderboard once, and crowns the Oracle with a role", async () => {
    const standing = { rank: 1, discordUserId: "300000000000000001", discordUserName: "Ana", points: 9, correct: 5, exact: 2, played: 6 };
    const day = { key: "predictions:day:m8:2026-12-20", slug: "m8", tournament: "M8", url: "/esports/m8", day: "2026-12-20", entries: [standing] };
    const oracle = { ...day, key: "predictions:oracle:m8", day: null, winners: [standing] };
    const s = setup({ ...EMPTY, days: [day], oracle: [oracle] });
    await s.manager.predictions();
    await s.manager.predictions();
    expect(s.posted).toHaveLength(2);
    expect(s.roles.calls).toEqual(["create Oracle du M8", "move 500000000000000009 9", "add 300000000000000001"]);
    expect(s.records.get("role:oracle:m8")?.data).toEqual({ roleId: "500000000000000009" });
    expect(s.records.get("predictions:oracle:m8")).toEqual({ status: "done", data: { roleId: "500000000000000009", winners: ["300000000000000001"] } });
  });

  it("does nothing outside the official server's channels", async () => {
    const s = setup({ ...EMPTY, post: [match()] });
    (s.manager as unknown as { deps: { predictionsChannelId: string } }).deps.predictionsChannelId = "200000000000000099";
    await s.manager.predictions();
    expect(s.posted).toEqual([]);
    expect(s.marks).toEqual([]);
  });

  it("crowns the week's champions once, moving the role from last week's", async () => {
    const weekly = [
      { rank: 1, discordUserId: "300000000000000001", discordUserName: "Ana", points: 40, days: 6, plays: 9, streak: 12 },
      { rank: 2, discordUserId: "300000000000000002", discordUserName: "Ben", points: 30, days: 5, plays: 6, streak: 0 },
    ];
    const s = setup(EMPTY, { weekly, now: Date.parse("2026-12-14T09:00:00Z") });
    s.records.set("role:weekly", { status: "done", data: { roleId: "500000000000000001", holders: ["300000000000000002", "300000000000000003"] } });
    s.roles.roles.push({ id: "500000000000000001", name: "Champion de la semaine", position: 4 });
    await s.manager.weekly();
    await s.manager.weekly();
    expect(s.posted).toHaveLength(1);
    expect(s.posted[0]!.channelId).toBe(CHANNEL);
    expect(s.roles.calls).toEqual(["remove 300000000000000003", "add 300000000000000001"]);
    expect(s.records.get("role:weekly")?.data).toEqual({ roleId: "500000000000000001", holders: ["300000000000000002", "300000000000000001"] });
    expect(s.records.get("weekly:2026-12-07")?.status).toBe("done");
  });

  it("waits for Monday morning", async () => {
    const s = setup(EMPTY, { now: Date.parse("2026-12-14T06:00:00Z") });
    await s.manager.weekly();
    expect(s.records.size).toBe(0);
  });
});

describe("official server commands", () => {
  it("are not global, but answered and localized everywhere", () => {
    const global = COMMANDS.map((c) => c.data().name);
    for (const c of SUPPORT_COMMANDS) {
      const data = c.data();
      expect(global).not.toContain(data.name);
      expect(commandMap().get(data.name)).toBe(c);
      const discordLocales = LOCALES.filter((l) => l !== "en").flatMap((l) => DISCORD_LOCALES[l]);
      for (const l of discordLocales) {
        expect(data.name_localizations?.[l], `${data.name} ${l}`).toMatch(/^[-_\p{L}\p{N}]{1,32}$/u);
        expect(data.description_localizations?.[l], `${data.name} ${l}`).toBeTruthy();
      }
    }
    expect(COMPONENTS.some((c) => c.prefix === "predict")).toBe(true);
    expect(teamCustomId(7, 1).length).toBeLessThan(100);
  });
});
