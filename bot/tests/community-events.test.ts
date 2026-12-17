import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../src/commands/index.js";
import { countVotes, isImage, newEntries, pickWinner, roleChange, type Scored, type ThreadMessage } from "../src/community/challenge-entries.js";
import { challengePost, winnerPost } from "../src/community/challenge-posts.js";
import { CHALLENGES, hintHeroes, NO_REPEAT_WEEKS, pickChallenge } from "../src/community/challenges.js";
import type { DiscordRole, RoleApi } from "../src/community/roles.js";
import {
  challengeCloseDue,
  challengeCutoff,
  challengeOpenDue,
  mondayOf,
  parisInstant,
  parisTime,
  shiftDay,
  voteOpenDue,
  voteResultsDue,
} from "../src/community/schedule.js";
import { lanePages, mergePicks, parseTierVoteId, pickerReply, resultsPost, votePost, type VoteHero } from "../src/community/tier-vote.js";
import { makeView } from "../src/embeds/common.js";
import { MESSAGES } from "../src/i18n/index.js";
import { TierVoteChallengeManager, messageContentEnabled, type EventsDiscord } from "../src/managers/tier-vote-challenge.js";
import type { ChallengeState, CommunityEventsApi, TierMonthState, TierResults } from "../src/site/community-events.js";

const view = makeView("https://mlbbdex.com", "test");
const at = (iso: string) => Date.parse(iso);

// ─────────────────────────────────────────────────────────────
// Schedule (Paris time, summer time included)
// ─────────────────────────────────────────────────────────────

describe("schedule", () => {
  it("reads Paris time on both sides of the clock changes", () => {
    expect(parisTime(at("2026-12-31T23:30:00Z"))).toMatchObject({ day: "2027-01-01", month: "2027-01", hour: 0, weekday: 5 });
    expect(parisTime(at("2027-07-01T08:00:00Z"))).toMatchObject({ day: "2027-07-01", hour: 10 });
    // Winter: UTC+1; summer: UTC+2; the change days themselves.
    expect(parisInstant("2026-12-20", 20)).toBe(at("2026-12-20T19:00:00Z"));
    expect(parisInstant("2027-03-28", 20)).toBe(at("2027-03-28T18:00:00Z"));
    expect(parisInstant("2027-10-31", 20)).toBe(at("2027-10-31T19:00:00Z"));
    expect(parisInstant("2027-03-27", 10)).toBe(at("2027-03-27T09:00:00Z"));
  });

  it("opens the month's vote on the 1st at 10:00, until the 25th", () => {
    expect(voteOpenDue(at("2027-01-01T08:59:00Z"))).toBeNull();
    expect(voteOpenDue(at("2027-01-01T09:00:00Z"))).toBe("2027-01");
    expect(voteOpenDue(at("2027-01-14T12:00:00Z"))).toBe("2027-01");
    expect(voteOpenDue(at("2027-01-26T12:00:00Z"))).toBeNull();
    // Summer time: 10:00 in Paris is 08:00 UTC.
    expect(voteOpenDue(at("2027-07-01T07:59:00Z"))).toBeNull();
    expect(voteOpenDue(at("2027-07-01T08:00:00Z"))).toBe("2027-07");
  });

  it("posts last month's results from the 1st at 9:00, caught up for a week", () => {
    // 31 December 23:30 UTC is already the 1st in Paris, but before nine.
    expect(voteResultsDue(at("2026-12-31T23:30:00Z"))).toBeNull();
    expect(voteResultsDue(at("2027-01-01T08:00:00Z"))).toBe("2026-12");
    expect(voteResultsDue(at("2027-01-07T20:00:00Z"))).toBe("2026-12");
    expect(voteResultsDue(at("2027-01-08T12:00:00Z"))).toBeNull();
    expect(voteResultsDue(at("2027-04-01T07:00:00Z"))).toBe("2027-03");
  });

  it("posts the challenge from Monday 10:00 to Saturday, closes it on Sunday 20:00, caught up until Tuesday", () => {
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
    expect(challengeOpenDue(at("2026-12-14T08:59:00Z"))).toBeNull();
    expect(challengeOpenDue(at("2026-12-14T09:00:00Z"))).toBe("2026-12-14");
    expect(challengeOpenDue(at("2026-12-19T22:00:00Z"))).toBe("2026-12-14");
    expect(challengeOpenDue(at("2026-12-20T12:00:00Z"))).toBeNull();

    expect(challengeCloseDue(at("2026-12-20T18:59:00Z"))).toBeNull();
    expect(challengeCloseDue(at("2026-12-20T19:00:00Z"))).toBe("2026-12-14");
    // Sunday 23:30 UTC is Monday in Paris: still last week's to close.
    expect(challengeCloseDue(at("2026-12-20T23:30:00Z"))).toBe("2026-12-14");
    expect(challengeCloseDue(at("2026-12-22T21:00:00Z"))).toBe("2026-12-14");
    expect(challengeCloseDue(at("2026-12-23T08:00:00Z"))).toBeNull();
    expect(challengeCloseDue(at("2026-12-18T12:00:00Z"))).toBeNull();
  });

  it("closes the entries at 20:00 Paris on the week's Sunday, summer time or not", () => {
    expect(challengeCutoff("2026-12-14")).toBe(at("2026-12-20T19:00:00Z"));
    // The Sunday the clocks go forward, then the one they go back.
    expect(challengeCutoff("2027-03-22")).toBe(at("2027-03-28T18:00:00Z"));
    expect(challengeCutoff("2027-10-25")).toBe(at("2027-10-31T19:00:00Z"));
    expect(challengeCloseDue(at("2027-03-28T18:00:00Z"))).toBe("2027-03-22");
    expect(challengeCloseDue(at("2027-03-28T17:59:00Z"))).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// Challenges
// ─────────────────────────────────────────────────────────────

describe("challenge list and rotation", () => {
  it("has about thirty challenges, each with its text", () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    const texts = (MESSAGES.events as { challenges: Record<string, string> }).challenges;
    expect(Object.keys(texts).sort()).toEqual(CHALLENGES.map((c) => c.id).sort());
  });

  it("never repeats a challenge within NO_REPEAT_WEEKS + 1 weeks, two years running", () => {
    const history: string[] = [];
    let week = "2026-12-14";
    for (let i = 0; i < 104; i++) {
      history.unshift(pickChallenge(week, history).id);
      week = shiftDay(week, 7);
    }
    for (let i = 0; i + NO_REPEAT_WEEKS + 1 <= history.length; i++) {
      const window = history.slice(i, i + NO_REPEAT_WEEKS + 1);
      expect(new Set(window).size, `weeks ${i}…`).toBe(window.length);
    }
  });

  it("draws the same challenge for the same week, and still draws one when every challenge is recent", () => {
    expect(pickChallenge("2026-12-14", ["underdog"])).toEqual(pickChallenge("2026-12-14", ["underdog"]));
    const all = CHALLENGES.map((c) => c.id);
    expect(all).toContain(pickChallenge("2026-12-14", all).id);
  });

  it("suggests heroes from the live statistics", () => {
    const rankings = [
      { slug: "a", name: "Alpha", winRate: 45.2, banRate: 1, pickRate: 0.3 },
      { slug: "b", name: "Bravo", winRate: 47.9, banRate: 40, pickRate: 0.1 },
      { slug: "c", name: "Charlie", winRate: 55, banRate: 10, pickRate: 1 },
      { slug: "d", name: "Delta", winRate: null, banRate: null, pickRate: null },
    ];
    expect(hintHeroes("lowWin", rankings)).toEqual(["Alpha", "Bravo"]);
    expect(hintHeroes("topWin", rankings)[0]).toBe("Charlie");
    expect(hintHeroes("highBan", rankings)[0]).toBe("Bravo");
    expect(hintHeroes("lowPick", rankings)[0]).toBe("Bravo");
    expect(hintHeroes("newest", [], [{ slug: "x", name: "Old", release: "9 September 2016" }, { slug: "y", name: "New", release: "29 June 2024" }, { slug: "z", name: "?", release: null }])).toEqual(["New", "Old"]);
  });
});

// ─────────────────────────────────────────────────────────────
// Entries, votes, winner
// ─────────────────────────────────────────────────────────────

const msg = (id: string, author: string, opts: { bot?: boolean; image?: boolean; at?: string } = {}): ThreadMessage => ({
  id,
  timestamp: opts.at ?? "2026-12-15T12:00:00.000000+00:00",
  author: { id: author, username: `user${author}`, ...(opts.bot ? { bot: true } : {}) },
  attachments: opts.image === false ? [] : [{ filename: "shot.png", content_type: "image/png" }],
});

describe("challenge entries", () => {
  const cutoff = challengeCutoff("2026-12-14");

  it("counts a member's first image post before the cutoff, once", () => {
    const entries = newEntries(
      [
        msg("1003", "u1"),
        msg("1001", "u1"),
        msg("1002", "u2", { image: false }),
        msg("1004", "bot", { bot: true }),
        msg("1005", "u3", { at: "2026-12-20T19:00:01.000000+00:00" }),
        msg("1006", "u4"),
        msg("1007", "u5"),
      ],
      new Set(["u5"]),
      cutoff,
    );
    expect(entries.map((e) => [e.discordUserId, e.messageId])).toEqual([
      ["u1", "1001"],
      ["u4", "1006"],
    ]);
  });

  it("tells images from other files", () => {
    expect(isImage({ content_type: "image/webp" })).toBe(true);
    expect(isImage({ content_type: "video/mp4", filename: "a.png" })).toBe(false);
    expect(isImage({ filename: "Screenshot.JPG" })).toBe(true);
    expect(isImage({ filename: "notes.txt" })).toBe(false);
  });

  it("leaves the bot and the author out of the votes", () => {
    expect(countVotes(["bot", "u1", "u2", "u3", "u2"], "u1", "bot")).toBe(2);
  });

  const scored = (messageId: string, votes: number): Scored => ({ discordUserId: `u${messageId}`, discordUserName: "x", messageId, postedAt: "", votes });

  it("gives the win to the most votes, a tie to the earliest entry, nothing without a vote", () => {
    expect(pickWinner([scored("200", 3), scored("100", 5), scored("300", 4)])?.messageId).toBe("100");
    expect(pickWinner([scored("300", 4), scored("200", 4), scored("1000", 4)])?.messageId).toBe("200");
    // Snowflakes compare as numbers: 99 is older than 100.
    expect(pickWinner([scored("100", 2), scored("99", 2)])?.messageId).toBe("99");
    expect(pickWinner([scored("100", 0)])).toBeNull();
    expect(pickWinner([])).toBeNull();
  });

  it("takes the role from last week's winner unless they won again", () => {
    expect(roleChange("a", "b")).toEqual({ add: ["b"], remove: ["a"], keep: [] });
    expect(roleChange("a", "a")).toEqual({ add: [], remove: [], keep: ["a"] });
    expect(roleChange(null, "b")).toEqual({ add: ["b"], remove: [], keep: [] });
    expect(roleChange("a", null)).toEqual({ add: [], remove: ["a"], keep: [] });
  });

  it("posts the challenge and the result without pinging anyone but the winner", () => {
    const post = challengePost(view, "2026-12-14", "underdog", ["Alpha"], "Weekly challenge");
    expect(post.embeds![0]!.description).toContain("48%");
    expect(post.embeds![0]!.description).toContain("Ideas: Alpha");
    expect(post.embeds![0]!.url).toMatch(/#challenge-2026-12-14$/);
    expect(post.allowed_mentions).toEqual({ parse: [] });
    const result = winnerPost(view, "2026-12-14", "1", "2", [scored("100", 5)], scored("100", 5), { name: "Weekly challenge", id: "9" });
    expect(result.embeds![0]!.description).toContain("<@u100>");
    expect(result.embeds![0]!.description).toContain("<@&9>");
    expect(result.allowed_mentions).toEqual({ parse: [], users: ["u100"] });
  });
});

// ─────────────────────────────────────────────────────────────
// Tier list vote
// ─────────────────────────────────────────────────────────────

const heroes = (n: number, lane = "Exp"): VoteHero[] => Array.from({ length: n }, (_, i) => ({ slug: `h${String(i).padStart(2, "0")}`, name: `Hero ${String(i).padStart(2, "0")}`, lanes: [lane] }));

describe("tier list vote", () => {
  it("cuts a lane into even menus of 25 options at most", () => {
    expect(lanePages(heroes(42), "Exp").map((p) => p.length)).toEqual([21, 21]);
    expect(lanePages(heroes(25), "Exp").map((p) => p.length)).toEqual([25]);
    expect(lanePages(heroes(51), "Exp").map((p) => p.length)).toEqual([17, 17, 17]);
    expect(lanePages(heroes(10, "Mid"), "Exp")).toEqual([]);
  });

  it("merges a menu's picks with the other menus', five at most", () => {
    expect(mergePicks(["a", "x"], ["a", "b", "c"], ["b", "c"])).toEqual(["x", "b", "c"]);
    expect(mergePicks(["a", "x"], ["a", "b"], [])).toEqual(["x"]);
    expect(mergePicks(["x", "y", "z"], ["a", "b", "c"], ["a", "b", "c"])).toBeNull();
    // A value not in the menu is ignored.
    expect(mergePicks([], ["a"], ["a", "evil"])).toEqual(["a"]);
  });

  it("reads its custom ids back, and refuses anything else", () => {
    expect(parseTierVoteId(["l", "2026-12", "Gold"])).toEqual({ kind: "lane", month: "2026-12", lane: "Gold" });
    expect(parseTierVoteId(["p", "2026-12", "Exp", "1"])).toEqual({ kind: "page", month: "2026-12", lane: "Exp", page: 1 });
    expect(parseTierVoteId(["c", "2026-12", "Roam"])).toEqual({ kind: "clear", month: "2026-12", lane: "Roam" });
    expect(parseTierVoteId(["l", "2026-13", "Gold"])).toBeNull();
    expect(parseTierVoteId(["l", "2026-12", "Top"])).toBeNull();
    expect(parseTierVoteId(["p", "2026-12", "Exp", "x"])).toBeNull();
    expect(COMPONENTS.some((c) => c.prefix === "ctv")).toBe(true);
  });

  it("posts a button per lane, and a picker showing the member's picks", () => {
    const post = votePost(view, "2026-12");
    const [lanes] = post.components as { components: { custom_id?: string }[] }[];
    expect(lanes!.components.map((c) => c.custom_id)).toEqual(["ctv:l:2026-12:Gold", "ctv:l:2026-12:Exp", "ctv:l:2026-12:Mid", "ctv:l:2026-12:Jungle", "ctv:l:2026-12:Roam"]);
    expect(post.embeds![0]!.title).toContain("December 2026");
    const picker = pickerReply(view, "2026-12", "Exp", lanePages(heroes(42), "Exp"), ["h01", "h30"]);
    const rows = picker.components as unknown as { components: { custom_id: string; max_values?: number; options?: { value: string; default: boolean }[] }[] }[];
    expect(rows).toHaveLength(3);
    expect(rows[0]!.components[0]!.max_values).toBe(5);
    expect(rows[0]!.components[0]!.options!.filter((o) => o.default).map((o) => o.value)).toEqual(["h01"]);
    expect(rows[1]!.components[0]!.options!.filter((o) => o.default).map((o) => o.value)).toEqual(["h30"]);
    expect(picker.embeds[0]!.description).toContain("(2/5)");
  });

  it("posts the results by lane and tier", () => {
    const results: TierResults = {
      month: "2026-12",
      voters: 3,
      lanes: [{ lane: "Gold", voters: 3, heroes: [{ slug: "a", name: "Alpha", votes: 3, share: 1, tier: "S" }] }],
    };
    const post = resultsPost(view, results);
    expect(post.embeds![0]!.fields![0]!.value).toContain("**S** · Alpha");
    expect(resultsPost(view, { month: "2026-12", voters: 0, lanes: [] }).embeds![0]!.description).toContain("Nobody");
  });
});


// ─────────────────────────────────────────────────────────────
// The manager, against fakes
// ─────────────────────────────────────────────────────────────

const GUILD = "100000000000000001";
const VOTE_CHANNEL = "200000000000000001";
const CHALLENGE_CHANNEL = "200000000000000002";
const BOT = "900000000000000001";

function fakeRoles(roles: DiscordRole[] = []) {
  const calls: string[] = [];
  const api: RoleApi = {
    list: async () => roles,
    async create(_g, role) {
      calls.push(`create ${role.name}`);
      const made = { id: "500000000000000009", name: role.name, position: 1 };
      roles.push(made);
      return made;
    },
    botTop: async () => 10,
    async move(_g, id, position) {
      calls.push(`move ${id} ${position}`);
    },
    async add(_g, user) {
      calls.push(`add ${user}`);
    },
    async remove(_g, user) {
      calls.push(`remove ${user}`);
    },
  };
  return { api, calls };
}

const OTHER = "100000000000000002";
const OTHER_VOTE = "200000000000000011";
const VOTE = { guildId: GUILD, channelId: VOTE_CHANNEL };
const CHALLENGE = { guildId: GUILD, channelId: CHALLENGE_CHANNEL };

function setup(now: number) {
  // Keyed `server:month` and `server:week`: every server has its own posts.
  const months = new Map<string, TierMonthState & { claimed: boolean }>();
  const weeks = new Map<string, NonNullable<ChallengeState["week"]> & { claimed: boolean; entries: ChallengeState["entries"]; roleId?: string | null; holderId?: string | null }>();
  const roleOf = new Map<string, ChallengeState["role"]>();
  const posted: { channelId: string; body: { embeds?: { url?: string }[]; components?: unknown[] } }[] = [];
  const edited: string[] = [];
  const reactions: string[] = [];
  const recent: Record<string, { id: string; author: { id: string }; embeds?: { url?: string }[]; components?: { components: { custom_id?: string }[] }[] }[]> = {};
  const thread: ThreadMessage[] = [];
  const voters: Record<string, string[]> = {};
  const clock = { now };
  const targets = { vote: [VOTE], challenge: [CHALLENGE] };
  const channels: Record<string, string[]> = { [GUILD]: [VOTE_CHANNEL, CHALLENGE_CHANNEL], [OTHER]: [OTHER_VOTE] };

  const api = {
    monthState: async (guild: string, month: string) => {
      const m = months.get(`${guild}:${month}`);
      return m ? { month, channelId: m.channelId, messageId: m.messageId, opened: m.opened, closed: m.closed } : null;
    },
    claimMonth: async (guild: string, month: string, step: "open" | "close") => {
      const m = months.get(`${guild}:${month}`) ?? { month, channelId: null, messageId: null, opened: false, closed: false, claimed: false };
      months.set(`${guild}:${month}`, m);
      if (m.claimed || (step === "open" ? m.opened : !m.opened || m.closed)) return false;
      m.claimed = true;
      return true;
    },
    releaseMonth: async (guild: string, month: string) => {
      months.get(`${guild}:${month}`)!.claimed = false;
    },
    opened: async (guild: string, month: string, channelId: string, messageId: string) => {
      Object.assign(months.get(`${guild}:${month}`)!, { channelId, messageId, opened: true, claimed: false });
    },
    results: async (month: string): Promise<TierResults> => ({ month, voters: 2, lanes: [{ lane: "Gold", voters: 2, heroes: [{ slug: "a", name: "Alpha", votes: 2, share: 1, tier: "S" }] }] }),
    closedMonth: async (guild: string, month: string) => {
      Object.assign(months.get(`${guild}:${month}`)!, { closed: true, claimed: false });
    },
    challengeState: async (guild: string, week: string): Promise<ChallengeState> => {
      const w = weeks.get(`${guild}:${week}`);
      return {
        week: w ? { week, challengeId: w.challengeId, channelId: w.channelId, messageId: w.messageId, threadId: w.threadId, lastMessageId: w.lastMessageId, opened: w.opened, closed: w.closed } : null,
        recent: [],
        role: roleOf.get(guild) ?? { roleId: null, holderId: null },
        entries: w?.entries ?? [],
      };
    },
    claimWeek: async (guild: string, week: string, step: "open" | "close") => {
      const w = weeks.get(`${guild}:${week}`) ?? { week, challengeId: null, channelId: null, messageId: null, threadId: null, lastMessageId: null, opened: false, closed: false, claimed: false, entries: [] };
      weeks.set(`${guild}:${week}`, w);
      if (w.claimed || (step === "open" ? w.opened : !w.opened || w.closed)) return false;
      w.claimed = true;
      return true;
    },
    releaseWeek: async (guild: string, week: string) => {
      weeks.get(`${guild}:${week}`)!.claimed = false;
    },
    openedWeek: async (guild: string, week: string, data: { challengeId: string; channelId: string; messageId: string; threadId: string | null }) => {
      Object.assign(weeks.get(`${guild}:${week}`)!, data, { opened: true, claimed: false });
    },
    addEntries: async (guild: string, week: string, entries: ChallengeState["entries"], last: string | null) => {
      const w = weeks.get(`${guild}:${week}`)!;
      const fresh = entries.filter((e) => !w.entries.some((x) => x.discordUserId === e.discordUserId));
      w.entries.push(...fresh);
      if (last) w.lastMessageId = last;
      return { accepted: fresh.map((e) => e.messageId) };
    },
    closedWeek: async (guild: string, week: string, data: { roleId: string | null; holderId: string | null }) => {
      Object.assign(weeks.get(`${guild}:${week}`)!, { closed: true, claimed: false });
      roleOf.set(guild, { roleId: data.roleId, holderId: data.holderId });
    },
  } as unknown as CommunityEventsApi;

  let nextId = 700000000000000000n;
  const discord: EventsDiscord = {
    async post(channelId, body) {
      nextId++;
      posted.push({ channelId, body: body as never });
      (recent[channelId] ??= []).unshift({ id: String(nextId), author: { id: BOT }, ...(body as object) } as never);
      return { id: String(nextId) };
    },
    async edit(_c, messageId) {
      edited.push(messageId);
    },
    recent: async (channelId) => recent[channelId] ?? [],
    startThread: async (_c, messageId) => ({ id: messageId }),
    messagesAfter: async (_t, after) => thread.filter((m) => BigInt(m.id) > BigInt(after)),
    async react(_c, messageId) {
      reactions.push(messageId);
    },
    reactors: async (_c, messageId) => voters[messageId] ?? [],
    closeThread: async () => undefined,
    appFlags: async () => 1 << 19,
  };
  const roles = fakeRoles();
  const manager = new TierVoteChallengeManager({
    botId: BOT,
    api,
    discord,
    roles: roles.api,
    voteTargets: async () => targets.vote,
    challengeTargets: async () => targets.challenge,
    ownsChannel: async (guild, id) => (channels[guild] ?? []).includes(id),
    stats: async () => ({ rankings: [{ slug: "a", name: "Alpha", winRate: 44, banRate: 1, pickRate: 1 }], heroes: [] }),
    siteUrl: "https://mlbbdex.com",
    now: () => clock.now,
  });
  const fresh = () =>
    new TierVoteChallengeManager({ ...(manager as unknown as { deps: ConstructorParameters<typeof TierVoteChallengeManager>[0] }).deps, now: () => clock.now });
  return { manager, fresh, months, weeks, posted, edited, reactions, recent, thread, voters, roles, clock, targets, role: () => roleOf.get(GUILD) };
}

describe("community events manager", () => {
  it("posts the month's vote once, even after a restart that lost the record", async () => {
    const s = setup(at("2026-12-01T10:00:00Z"));
    await s.manager.tierVote(VOTE);
    await s.manager.tierVote(VOTE);
    expect(s.posted).toHaveLength(1);
    expect(s.months.get(`${GUILD}:2026-12`)?.opened).toBe(true);
    // The site never heard of the post (crash right after it): found in the channel, not posted again.
    s.months.set(`${GUILD}:2026-12`, { month: "2026-12", channelId: null, messageId: null, opened: false, closed: false, claimed: false });
    await s.fresh().tierVote(VOTE);
    expect(s.posted).toHaveLength(1);
    expect(s.months.get(`${GUILD}:2026-12`)?.messageId).toBe(s.recent[VOTE_CHANNEL]![0]!.id);
  });

  it("posts last month's results, closes its vote post, then opens the new month", async () => {
    const s = setup(at("2027-01-01T09:30:00Z"));
    s.months.set(`${GUILD}:2026-12`, { month: "2026-12", channelId: VOTE_CHANNEL, messageId: "600000000000000001", opened: true, closed: false, claimed: false });
    await s.manager.tierVote(VOTE);
    expect(s.posted.map((p) => p.body.embeds?.[0]?.url?.endsWith("#2026-12"))).toEqual([true, false]);
    expect(s.edited).toEqual(["600000000000000001"]);
    expect(s.months.get(`${GUILD}:2026-12`)?.closed).toBe(true);
    expect(s.months.get(`${GUILD}:2027-01`)?.opened).toBe(true);
    await s.fresh().tierVote(VOTE);
    expect(s.posted).toHaveLength(2);
  });

  it("posts the vote in every server that has a channel, once each, in one round", async () => {
    const s = setup(at("2026-12-01T10:00:00Z"));
    s.targets.vote = [VOTE, { guildId: OTHER, channelId: OTHER_VOTE }];
    s.targets.challenge = [];
    await s.manager.tick();
    await s.manager.tick();
    await s.fresh().tick();
    expect(s.posted.map((p) => p.channelId).sort()).toEqual([VOTE_CHANNEL, OTHER_VOTE].sort());
    expect(s.months.get(`${OTHER}:2026-12`)?.opened).toBe(true);
  });

  it("leaves a server alone while another process holds its lease", async () => {
    const s = setup(at("2026-12-01T10:00:00Z"));
    s.months.set(`${GUILD}:2026-12`, { month: "2026-12", channelId: null, messageId: null, opened: false, closed: false, claimed: true });
    await s.manager.tierVote(VOTE);
    expect(s.posted).toEqual([]);
  });

  it("runs a whole challenge week: post and thread, entries with the vote emoji, winner and role", async () => {
    const s = setup(at("2026-12-14T09:00:00Z"));
    await s.manager.challenge(CHALLENGE);
    expect(s.posted).toHaveLength(1);
    const week = s.weeks.get(`${GUILD}:2026-12-14`)!;
    expect(week.opened).toBe(true);
    expect(week.threadId).toBe(week.messageId);

    const base = BigInt(week.threadId!);
    const id = (n: number) => String(base + BigInt(n));
    s.thread.push(msg(id(1), "300000000000000001"), msg(id(2), "300000000000000002"), msg(id(3), "300000000000000001"), msg(id(4), "300000000000000003", { image: false }));
    s.clock.now = at("2026-12-15T12:00:00Z");
    await s.manager.challenge(CHALLENGE);
    expect(s.reactions).toEqual([id(1), id(2)]);
    // Read again two minutes later: nothing new, nothing added twice.
    s.clock.now = at("2026-12-15T12:03:00Z");
    await s.manager.challenge(CHALLENGE);
    expect(s.reactions).toHaveLength(2);

    s.voters[id(1)] = [BOT, "300000000000000002", "300000000000000009"];
    s.voters[id(2)] = [BOT, "300000000000000001", "300000000000000008", "300000000000000007"];
    s.clock.now = at("2026-12-20T19:05:00Z");
    await s.manager.challenge(CHALLENGE);
    await s.fresh().challenge(CHALLENGE);
    expect(s.posted).toHaveLength(2);
    expect(s.posted[1]!.body.embeds![0]!.url).toMatch(/#challenge-2026-12-14-result$/);
    expect(s.roles.calls).toEqual(["create Weekly challenge", "move 500000000000000009 9", "add 300000000000000002"]);
    expect(s.role()).toEqual({ roleId: "500000000000000009", holderId: "300000000000000002" });
    expect(s.weeks.get(`${GUILD}:2026-12-14`)?.closed).toBe(true);
  });

  it("does nothing in a channel that is not that server's", async () => {
    const s = setup(at("2026-12-01T10:00:00Z"));
    await s.manager.tierVote({ guildId: GUILD, channelId: "200000000000000099" });
    expect(s.posted).toEqual([]);
    expect([...s.months.values()].some((m) => m.claimed || m.opened)).toBe(false);
  });

  it("knows when the screenshots are readable", () => {
    expect(messageContentEnabled(1 << 18)).toBe(true);
    expect(messageContentEnabled(1 << 19)).toBe(true);
    expect(messageContentEnabled(1 << 15)).toBe(false);
  });
});
