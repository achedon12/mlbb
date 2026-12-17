import { describe, expect, it } from "vitest";
import { activityEmbed, boardEmbed, dayEnd, levelRoleChange, levelUpPost, playUrl, progressBar, reminderDay, reminderMessage } from "../src/community/levels.js";
import type { DiscordRole, RoleApi } from "../src/community/roles.js";
import { profileReply } from "../src/commands/profile.js";
import { makeView } from "../src/embeds/common.js";
import { LevelsManager, type LevelsDiscord } from "../src/managers/levels.js";
import type { LevelsApi, LevelSync, ReminderDue } from "../src/site/levels.js";

/**
 * Activity levels and streak reminders: the pure pieces, and the manager
 * moving roles, posting level-ups once and sending one DM per day.
 */

const view = makeView("https://mlbbdex.com", "levels");
const GUILD = "100000000000000001";
const CHANNEL = "200000000000000001";
const USER = "300000000000000001";
const OTHER = "300000000000000002";

describe("levels, pure", () => {
  it("draws the progress bar", () => {
    expect(progressBar(0, 0, 100)).toBe("▱".repeat(10));
    expect(progressBar(50, 0, 100)).toBe("▰".repeat(5) + "▱".repeat(5));
    expect(progressBar(500, 0, 100)).toBe("▰".repeat(10));
  });

  it("keeps only the milestone's role among the level roles", () => {
    const roles = { "5": "r5", "10": "r10" };
    expect(levelRoleChange(["x", "r5"], roles, 10)).toEqual({ add: "r10", remove: ["r5"] });
    expect(levelRoleChange(["r10"], roles, 10)).toEqual({ add: null, remove: [] });
    expect(levelRoleChange([], {}, 10)).toEqual({ add: null, remove: [] });
  });

  it("shows level, XP, progress and streak on /profile", () => {
    const embed = activityEmbed(view, { level: 3, xp: 300, levelXp: 270, nextXp: 390, milestone: 0, streak: { days: 4, playedToday: false }, reminders: true }, "Leo");
    expect(embed.title).toBe("Leo's activity");
    expect(embed.description).toContain("**Level 3** · 300 XP");
    expect(embed.description).toContain("30/120");
    expect(embed.description).toContain("4-day daily game streak: play today");
  });

  it("puts the level embed with the card, or alone when there is no card", () => {
    const embed = activityEmbed(view, { level: 1, xp: 80, levelXp: 75, nextXp: 165, milestone: 0, streak: { days: 0, playedToday: false }, reminders: true }, "Leo");
    const withCard = profileReply(view, { png: Buffer.from("x") }, { own: true, targetName: "Leo" }, embed);
    expect(withCard.visibility === "channel" && withCard.embeds).toEqual([embed]);
    const alone = profileReply(view, { reason: "notLinked" }, { own: true, targetName: "Leo" }, embed);
    expect(alone.visibility).toBe("channel");
    expect(alone.visibility === "channel" && alone.files).toEqual([]);
    expect(profileReply(view, { reason: "notLinked" }, { own: true, targetName: "Leo" }).visibility).toBe("private");
  });

  it("lists the board with mentions and the asker's place", () => {
    const embed = boardEmbed(view, { entries: [{ rank: 1, discordUserId: USER, level: 7, xp: 900 }], me: null, members: 1 }, "MLBBDex");
    expect(embed.title).toBe("📈 Levels · MLBBDex");
    expect(embed.description).toContain(`🥇 <@${USER}> — Level **7** · 900 XP`);
    expect(embed.description).toContain("You have no XP here yet.");
  });

  it("posts level-ups without pinging", () => {
    const body = levelUpPost(view, USER, 10, { name: "Lv 10 · Regular", id: "r10" });
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(body.embeds![0]!.description).toBe(`🎉 <@${USER}> reached **level 10** and earns the <@&r10> role!`);
  });

  it("sends reminders in the Paris evening only, ending at the UTC midnight", () => {
    expect(reminderDay(Date.parse("2026-12-17T18:59:00Z"))).toBeNull(); // 19:59 Paris
    expect(reminderDay(Date.parse("2026-12-17T19:00:00Z"))).toBe("2026-12-17");
    expect(reminderDay(Date.parse("2026-12-17T22:30:00Z"))).toBeNull(); // 23:30 Paris
    expect(reminderDay(Date.parse("2026-07-17T18:00:00Z"))).toBe("2026-07-17"); // 20:00 summer time
    expect(dayEnd(Date.parse("2026-12-17T19:00:00Z"))).toBe(Date.parse("2026-12-18T00:00:00Z"));
    expect(playUrl(GUILD, CHANNEL)).toBe(`https://discord.com/channels/${GUILD}/${CHANNEL}`);
    const dm = reminderMessage(view, 5, Date.parse("2026-12-18T00:00:00Z"), playUrl(GUILD, null));
    expect(dm.embeds![0]!.description).toContain("<t:1797552000:R>");
    const buttons = (dm.components![0] as { components: { custom_id?: string; url?: string }[] }).components;
    expect(buttons.map((b) => b.custom_id ?? b.url)).toEqual([`https://discord.com/channels/${GUILD}`, "streak:off"]);
  });
});

function fakeRoles(roles: DiscordRole[] = []) {
  const calls: string[] = [];
  let next = 1;
  const api: RoleApi = {
    list: async () => roles,
    async create(_g, role) {
      calls.push(`create ${role.name}`);
      const made = { id: `50000000000000000${next++}`, name: role.name, position: 1 };
      roles.push(made);
      return made;
    },
    botTop: async () => 10,
    move: async () => undefined,
    async add(_g, user, role) {
      calls.push(`add ${user} ${role}`);
    },
    async remove(_g, user, role) {
      calls.push(`remove ${user} ${role}`);
    },
  };
  return { api, calls };
}

function setup(sync: LevelSync, opts: { members?: Record<string, string[]>; due?: ReminderDue[]; now?: number; dmFails?: boolean } = {}) {
  const log: string[] = [];
  const claimed = new Set<string>();
  const api = {
    sync: async () => sync,
    done: async (g: string, u: string, m: number) => void log.push(`done ${g} ${u} ${m}`),
    release: async (g: string, u: string) => void log.push(`release ${g} ${u}`),
    update: async (g: string, patch: { roles?: Record<string, string> }) => {
      log.push(`roles ${g} ${Object.keys(patch.roles ?? {}).join(",")}`);
      return { on: true, channelId: null, streakReminders: false, roles: patch.roles ?? {} };
    },
    due: async () => opts.due ?? [],
    claimReminder: async (u: string, day: string) => {
      const key = `${u}:${day}`;
      if (claimed.has(key)) return false;
      claimed.add(key);
      return true;
    },
  } as unknown as LevelsApi;
  const discord: LevelsDiscord = {
    member: async (_g, u) => (opts.members && u in opts.members ? { roles: opts.members[u]! } : null),
    post: async (channelId) => void log.push(`post ${channelId}`),
    dm: async (u) => {
      if (opts.dmFails) throw Object.assign(new Error("closed"), { code: 50007 });
      log.push(`dm ${u}`);
    },
  };
  const roles = fakeRoles();
  const manager = new LevelsManager({ api, discord, roles: roles.api, ownsChannel: async () => true, siteUrl: "https://mlbbdex.com", home: null, now: () => opts.now ?? Date.parse("2026-12-17T19:30:00Z") });
  return { manager, log, roles };
}

describe("levels manager", () => {
  const guild = { guildId: GUILD, channelId: CHANNEL, roles: {} };

  it("creates the level roles once, moves the member's role, marks done, then posts", async () => {
    const { manager, log, roles } = setup(
      { guilds: [guild], changes: [{ guildId: GUILD, discordUserId: USER, level: 10, milestone: 10, announce: true }] },
      { members: { [USER]: [] } },
    );
    await manager.levels();
    expect(roles.calls.filter((c) => c.startsWith("create"))).toHaveLength(5);
    expect(roles.calls).toContain(`add ${USER} 500000000000000002`);
    expect(log).toEqual([`roles ${GUILD} 5,10,20,35,50`, `done ${GUILD} ${USER} 10`, `post ${CHANNEL}`]);
    // A second round adopts the roles: nothing created twice.
    await manager.levels();
    expect(roles.calls.filter((c) => c.startsWith("create"))).toHaveLength(5);
  });

  it("gives the role silently the first time a member is seen, and skips members gone", async () => {
    const { manager, log } = setup(
      {
        guilds: [guild],
        changes: [
          { guildId: GUILD, discordUserId: USER, level: 5, milestone: 5, announce: false },
          { guildId: GUILD, discordUserId: OTHER, level: 5, milestone: 5, announce: true },
        ],
      },
      { members: { [USER]: [] } },
    );
    await manager.levels();
    expect(log).toContain(`done ${GUILD} ${USER} 5`);
    expect(log).toContain(`done ${GUILD} ${OTHER} 5`);
    expect(log.filter((l) => l.startsWith("post"))).toEqual([]);
  });

  it("sends one reminder per member and day, members only, closed DMs quietly", async () => {
    const due = [
      { discordUserId: USER, streak: 4, guildId: GUILD, channelId: null },
      { discordUserId: OTHER, streak: 9, guildId: GUILD, channelId: null },
    ];
    const { manager, log } = setup({ guilds: [], changes: [] }, { members: { [USER]: [] }, due });
    await manager.reminders();
    await manager.reminders();
    expect(log.filter((l) => l.startsWith("dm"))).toEqual([`dm ${USER}`]);

    const early = setup({ guilds: [], changes: [] }, { members: { [USER]: [] }, due, now: Date.parse("2026-12-17T12:00:00Z") });
    await early.manager.reminders();
    expect(early.log).toEqual([]);

    const closed = setup({ guilds: [], changes: [] }, { members: { [USER]: [] }, due, dmFails: true });
    await expect(closed.manager.reminders()).resolves.toBeUndefined();
  });
});
