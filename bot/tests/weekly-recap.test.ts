import { describe, expect, it } from "vitest";
import { commandMap } from "../src/commands/index.js";
import { recapDue, recapMarker, recapPost, recapRange } from "../src/community/recap.js";
import { makeView } from "../src/embeds/common.js";
import { WeeklyRecapManager, type RecapDiscord } from "../src/managers/weekly-recap.js";
import { recapKey, weeklyRecap, type RecapTarget, type WeeklyRecap } from "../src/site/recap.js";

const view = makeView("https://mlbbdex.com", "test");
const at = (iso: string) => Date.parse(iso);
const WEEK = "2026-12-14";
const GUILD = "100000000000000001";
const OFFICIAL = "100000000000000002";
const CHANNEL = "200000000000000001";
const BOT = "900000000000000001";

const full: WeeklyRecap = {
  week: WEEK,
  leaders: [
    { rank: 1, discordUserName: "Alpha", points: 42, days: 6 },
    { rank: 2, discordUserName: "Beta", points: 30, days: 5 },
  ],
  predictors: [{ rank: 1, discordUserName: "Seer", points: 7, correct: 5, played: 6 }],
  challenge: { discordUserId: "300000000000000001", discordUserName: "Snap", votes: 1 },
  hero: { slug: "layla", name: "Layla", pickRate: 3.25 },
  lfgPosts: 12,
  ticketsClosed: 3,
  previousMembers: 100,
};
const empty = weeklyRecap.parse({ week: WEEK });

type Embed = { title: string; url: string; description: string; fields?: { name: string; value: string }[] };
const embedOf = (body: ReturnType<typeof recapPost>) => (body.embeds as Embed[])[0]!;

describe("weekly recap schedule", () => {
  it("is due from Sunday 21:00 Paris until Monday noon", () => {
    expect(recapDue(at("2026-12-20T19:59:00Z"))).toBeNull();
    expect(recapDue(at("2026-12-20T20:00:00Z"))).toBe(WEEK);
    // Monday in Paris, still last week's recap.
    expect(recapDue(at("2026-12-21T10:59:00Z"))).toBe(WEEK);
    expect(recapDue(at("2026-12-21T11:00:00Z"))).toBeNull();
    expect(recapDue(at("2026-12-17T20:00:00Z"))).toBeNull();
    // Summer time: 21:00 in Paris is 19:00 UTC.
    expect(recapDue(at("2027-06-27T19:00:00Z"))).toBe("2027-06-21");
  });

  it("covers the Paris week up to now", () => {
    expect(recapRange(WEEK, at("2026-12-20T20:00:00Z"))).toEqual({ from: at("2026-12-13T23:00:00Z"), to: at("2026-12-20T20:00:00Z") });
    expect(recapRange(WEEK, at("2026-12-21T10:00:00Z")).to).toBe(at("2026-12-20T23:00:00Z"));
  });
});

describe("weekly recap post", () => {
  it("shows every section with data, names never pinged", () => {
    const body = recapPost(view, WEEK, full, { champions: true, members: 112 });
    const embed = embedOf(body);
    expect(embed.url.endsWith(recapMarker(WEEK))).toBe(true);
    expect(embed.url.startsWith("https://mlbbdex.com/en")).toBe(true);
    const text = (embed.fields ?? []).map((f) => `${f.name}\n${f.value}`).join("\n");
    expect(text).toContain("🥇 Alpha · **42** pts");
    expect(text).toContain("Seer · **7** pts · 5/6 right");
    expect(text).toContain("Snap wins with **1** vote.");
    expect(text).toContain("[Layla](https://mlbbdex.com/en/heroes/layla");
    expect(text).toContain("Members: **112** (+12)");
    expect(text).toContain("LFG posts: **12**");
    expect(text).toContain("Tickets solved: **3**");
    expect(text).toContain("Monday morning");
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(JSON.stringify(body.components)).toContain("https://mlbbdex.com/en?");
  });

  it("leaves out the champions' note without them, and empty sections", () => {
    const embed = embedOf(recapPost(view, WEEK, { ...full, challenge: null, lfgPosts: 0, ticketsClosed: 0, previousMembers: null }, { champions: false, members: 50 }));
    const text = (embed.fields ?? []).map((f) => f.value).join("\n");
    expect(text).not.toContain("Snap");
    expect(text).not.toContain("Monday morning");
    expect(text).not.toContain("LFG");
    expect(text).toContain("Members: **50**");
    expect(text).not.toContain("(+");
  });

  it("says the week was quiet when nothing happened", () => {
    const embed = embedOf(recapPost(view, WEEK, empty, { champions: false, members: null }));
    expect(embed.fields ?? []).toHaveLength(0);
    expect(embed.description).toContain("quiet week");
  });

  it("parses a partial answer from the site", () => {
    expect(weeklyRecap.parse({ week: WEEK, leaders: "nope", lfgPosts: 2 })).toMatchObject({ leaders: [], lfgPosts: 2, hero: null, previousMembers: null });
  });
});

describe("weekly recap manager", () => {
  function setup(targets: RecapTarget[], opts: { claimed?: Set<string>; recent?: { id: string; author: { id: string }; embeds: { url: string }[] }[]; owns?: boolean } = {}) {
    const s = {
      posted: [] as { channelId: string; body: unknown }[],
      done: new Map<string, Record<string, unknown>>(),
      released: [] as string[],
      recapCalls: 0,
      claims: opts.claimed ?? new Set<string>(),
    };
    const discord: RecapDiscord = {
      async post(channelId, body) {
        s.posted.push({ channelId, body });
        return { id: `m${s.posted.length}` };
      },
      async recent() {
        return opts.recent ?? [];
      },
      async memberCount() {
        return 120;
      },
    };
    let now = at("2026-12-20T20:05:00Z");
    const manager = new WeeklyRecapManager({
      botId: BOT,
      records: {
        async claim(key) {
          if (s.claims.has(key)) return false;
          s.claims.add(key);
          return true;
        },
        async done(key, data = {}) {
          s.done.set(key, data);
          return {};
        },
        async release(key) {
          s.claims.delete(key);
          s.released.push(key);
          return {};
        },
      },
      site: {
        async guilds() {
          return targets;
        },
        async recap() {
          s.recapCalls += 1;
          return full;
        },
      },
      discord,
      ownsChannel: async () => opts.owns ?? true,
      siteUrl: "https://mlbbdex.com",
      championGuilds: async () => [OFFICIAL],
      now: () => now,
    });
    return { s, manager, setNow: (iso: string) => (now = at(iso)) };
  }

  it("posts once per server and week, with the member count saved", async () => {
    const { s, manager } = setup([
      { guildId: GUILD, channelId: CHANNEL },
      { guildId: OFFICIAL, channelId: "200000000000000002" },
    ]);
    await manager.tick();
    await manager.tick();
    expect(s.posted).toHaveLength(2);
    expect(s.done.get(recapKey(GUILD, WEEK))).toEqual({ messageId: "m1", members: 120 });
    // The champions' note only where the weekly champions are posted.
    expect(JSON.stringify(s.posted[0]!.body)).not.toContain("Monday morning");
    expect(JSON.stringify(s.posted[1]!.body)).toContain("Monday morning");
  });

  it("does nothing outside the window, nor for a server already claimed", async () => {
    const { s, manager, setNow } = setup([{ guildId: GUILD, channelId: CHANNEL }], { claimed: new Set([recapKey(GUILD, WEEK)]) });
    await manager.tick();
    expect(s.posted).toHaveLength(0);
    setNow("2026-12-18T20:00:00Z");
    await manager.tick();
    expect(s.posted).toHaveLength(0);
  });

  it("finds a post made before a restart instead of posting again", async () => {
    const recent = [{ id: "old", author: { id: BOT }, embeds: [{ url: `https://mlbbdex.com/en${recapMarker(WEEK)}` }] }];
    const { s, manager } = setup([{ guildId: GUILD, channelId: CHANNEL }], { recent });
    await manager.tick();
    expect(s.posted).toHaveLength(0);
    expect(s.recapCalls).toBe(0);
    expect(s.done.get(recapKey(GUILD, WEEK))?.messageId).toBe("old");
  });

  it("skips a channel the bot cannot use, without claiming it", async () => {
    const { s, manager } = setup([{ guildId: GUILD, channelId: CHANNEL }], { owns: false });
    await manager.tick();
    expect(s.posted).toHaveLength(0);
    expect(s.claims.size).toBe(0);
  });
});

describe("/recap", () => {
  it("is a global command for server managers", () => {
    const data = commandMap().get("recap")!.data() as { default_member_permissions?: string; options?: { name: string }[] };
    expect(data.default_member_permissions).toBe("32");
    expect(data.options?.map((o) => o.name)).toEqual(["channel"]);
  });
});
