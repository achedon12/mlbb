import { describe, expect, it, vi } from "vitest";
import { planRoleChange } from "../src/discord/role-menus.js";
import { makeView } from "../src/embeds/common.js";
import { onboardingMessage, onboardingSelectId } from "../src/embeds/onboarding.js";
import {
  applyChange,
  memberBadge,
  ONBOARDING_ROLES,
  OnboardingRoles,
  planGroupChange,
  planRoles,
  rankLevel,
  specsOf,
  type OnboardingRoleSpec,
} from "../src/managers/onboarding.js";
import { communitySettings } from "../src/site/community.js";

const GUILD = "100000000000000001";
const id = (n: number) => `7000000000000000${String(n).padStart(2, "0")}`;

describe("role planning", () => {
  const lanes = specsOf("lane");

  it("keeps a remembered role whatever it is called now", () => {
    const plan = planRoles(lanes, { lane_gold: id(1) }, [{ id: id(1), name: "Gold mains (renamed)" }]);
    expect(plan.ids.lane_gold).toBe(id(1));
    expect(plan.adopted).toEqual([]);
    expect(plan.create.map((s) => s.key)).toEqual(["lane_exp", "lane_mid", "lane_jungle", "lane_roam"]);
  });

  it("adopts a role of the exact name (case and spaces aside) instead of creating it", () => {
    const plan = planRoles(lanes, {}, [{ id: id(2), name: "  plays   JUNGLE " }]);
    expect(plan.ids.lane_jungle).toBe(id(2));
    expect(plan.adopted).toEqual(["lane_jungle"]);
    expect(plan.create).toHaveLength(4);
  });

  it("recreates a remembered role that was deleted, and never adopts a role remembered for another key", () => {
    const plan = planRoles(lanes, { lane_gold: id(9), lane_mid: id(3) }, [{ id: id(3), name: "Plays Gold Lane" }]);
    expect(plan.ids.lane_mid).toBe(id(3));
    expect(plan.ids.lane_gold).toBeUndefined();
    expect(plan.create.map((s) => s.key)).toContain("lane_gold");
  });

  it("never names a self-assigned role like a verified linked role", () => {
    const linked = ["Epic", "Legend", "Mythic", "Mythical Honor", "Mythical Glory", "Mythical Immortal", "Gold Lane", "EXP Lane", "Mid Lane", "Jungler", "Roamer"];
    for (const spec of ONBOARDING_ROLES) expect(linked).not.toContain(spec.name);
  });
});

describe("member changes", () => {
  const groupIds = [id(1), id(2), id(3)];

  it("makes the picks exactly the member's roles of the group", () => {
    expect(planGroupChange("lane", groupIds, new Set([id(1), id(9)]), [id(2), id(3)])).toEqual({ add: [id(2), id(3)], remove: [id(1)] });
    expect(planGroupChange("lane", groupIds, new Set([id(1)]), [])).toEqual({ add: [], remove: [id(1)] });
  });

  it("swaps a rank (one at a time) and refuses two", () => {
    expect(planGroupChange("rank", groupIds, new Set([id(1)]), [id(3)])).toEqual({ add: [id(3)], remove: [id(1)] });
    expect(planGroupChange("rank", groupIds, new Set(), [id(1), id(2)])).toBeNull();
  });

  it("refuses a value outside the group or repeated", () => {
    expect(planGroupChange("lane", groupIds, new Set(), [id(8)])).toBeNull();
    expect(planGroupChange("lane", groupIds, new Set(), [id(1), id(1)])).toBeNull();
  });

  it("leaves the role menus' own rules as they were", () => {
    const menu = { mode: "multiple" as const, options: groupIds.map((roleId) => ({ roleId })) };
    expect(planRoleChange(menu, new Set([id(1)]), { type: "select", values: [id(1)] })).toEqual({ add: [], remove: [id(1)] });
  });

  it("applies one role at a time after the check, and reports a refusal", async () => {
    const add = vi.fn(async () => undefined);
    const remove = vi.fn(async () => undefined);
    expect(await applyChange({ add: [id(1)], remove: [id(2)] }, () => ({ ok: true }), add, remove)).toEqual({ kind: "changed", added: [id(1)], removed: [id(2)] });
    expect(add).toHaveBeenCalledWith(id(1));
    expect(await applyChange({ add: [id(1)], remove: [] }, () => ({ ok: false, reason: "dangerous", roleId: id(1) }), add, remove)).toEqual({ kind: "refused" });
    expect(await applyChange({ add: [], remove: [] }, () => ({ ok: true }), add, remove)).toEqual({ kind: "unchanged" });
    const forbidden = Object.assign(new Error("Missing Permissions"), { code: 50013, status: 403 });
    expect(await applyChange({ add: [id(1)], remove: [] }, () => ({ ok: true }), async () => Promise.reject(forbidden), remove)).toEqual({ kind: "refused" });
  });
});

describe("badges", () => {
  it("reads ranks from the linked and the onboarding names", () => {
    expect(rankLevel("Epic")).toBe(4);
    expect(rankLevel("Rank: Mythical Glory")).toBe(8);
    expect(rankLevel("Mythique+")).toBe(6);
    expect(rankLevel("Moderator")).toBeNull();
  });

  it("shows the highest rank, a verified one before a self-declared one, else a lane", () => {
    const roles = [
      { id: id(1), name: "Rank: Legend", position: 3 },
      { id: id(2), name: "Epic", position: 9 },
      { id: id(3), name: "Plays Jungle", position: 2 },
    ];
    expect(memberBadge(roles, new Set([id(1)]))).toBe(id(1));
    const tie = [
      { id: id(4), name: "Rank: Mythic", position: 3 },
      { id: id(5), name: "Mythic", position: 1 },
    ];
    expect(memberBadge(tie, new Set([id(4)]))).toBe(id(5));
    expect(memberBadge([{ id: id(3), name: "Plays Jungle", position: 2 }, { id: id(6), name: "Jungler", position: 5 }])).toBe(id(6));
    expect(memberBadge([{ id: id(7), name: "Member", position: 1 }])).toBeNull();
  });
});

describe("keeping the roles", () => {
  function setup(existing: { id: string; name: string }[], remembered: Record<string, string> = {}) {
    let next = 50;
    const saved: Record<string, string>[] = [];
    const create = vi.fn(async (_guild: string, _spec: OnboardingRoleSpec) => ({ ok: true as const, id: id(next++) }));
    const roles = new OnboardingRoles({
      remembered: async () => remembered,
      remember: async (_g, ids) => {
        saved.push(ids);
        remembered = ids;
        existing = [...existing, ...Object.values(ids).filter((v) => !existing.some((r) => r.id === v)).map((v) => ({ id: v, name: "?" }))];
      },
      discord: { roles: () => existing, create },
    });
    return { roles, create, saved };
  }

  it("creates the missing roles once, even for two picks at the same time", async () => {
    const { roles, create, saved } = setup([{ id: id(1), name: "Rank: Epic" }]);
    const [a, b] = await Promise.all([roles.ensure(GUILD, ["rank"]), roles.ensure(GUILD, ["rank"])]);
    expect(a).toEqual(b);
    expect(create).toHaveBeenCalledTimes(specsOf("rank").length - 1);
    if (a.ok) expect(a.ids.rank_epic).toBe(id(1));
    expect(saved).toHaveLength(1);
  });

  it("stops at a refusal and remembers what exists", async () => {
    const { roles, saved } = setup([{ id: id(1), name: "English" }]);
    const failing = new OnboardingRoles({
      remembered: async () => ({}),
      remember: async (_g, ids) => saved.push(ids),
      discord: { roles: () => [{ id: id(1), name: "English" }], create: async () => ({ ok: false, reason: "forbidden" }) },
    });
    expect(await failing.ensure(GUILD, ["lang"])).toEqual({ ok: false, reason: "forbidden" });
    expect(saved.at(-1)).toEqual({ lang_en: id(1) });
    expect(await roles.ensure(GUILD, ["lang"])).toMatchObject({ ok: true });
  });

  it("does nothing for a server not on this shard", async () => {
    const roles = new OnboardingRoles({ remembered: async () => ({}), remember: async () => undefined, discord: { roles: () => null, create: vi.fn() } });
    expect(await roles.ensure(GUILD, ["lane"])).toEqual({ ok: false, reason: "unknown_guild" });
  });
});

describe("onboarding message", () => {
  const view = makeView("https://mlbbdex.com", "onboarding");

  it("pings the newcomer alone, carries the server in the pickers and links the account page", () => {
    const body = onboardingMessage(view, GUILD, { id: id(1), name: "@everyone *x*", guildName: "MLBBDex" });
    expect(body.content).toBe(`<@${id(1)}>`);
    expect(body.allowed_mentions).toEqual({ parse: [], users: [id(1)] });
    const ids = body.components.flatMap((r) => r.components.map((c) => ("custom_id" in c ? c.custom_id : "url" in c ? c.url : null)));
    expect(ids.slice(0, 3)).toEqual([onboardingSelectId(GUILD, "lang"), onboardingSelectId(GUILD, "lane"), onboardingSelectId(GUILD, "rank")]);
    expect(ids[3]).toMatch(/^https:\/\/mlbbdex\.com\/en\/account\?.*#discord-card$/);
    expect(JSON.stringify(body.embeds)).not.toContain("@everyone");
  });

  it("pings nobody as a panel", () => {
    const body = onboardingMessage(view, GUILD);
    expect(body.content).toBeUndefined();
    expect(body.allowed_mentions).toEqual({ parse: [] });
  });
});

describe("community settings from the site", () => {
  it("reads defaults from a partial answer and drops bad role entries", () => {
    const parsed = communitySettings.parse({ data: { lfgChannelId: "nope", onboardingDm: true, onboardingRoles: { lane_gold: id(1), "bad key": id(2), rank_epic: 5 } } });
    expect(parsed).toEqual({ lfgChannelId: null, lfgVoiceCategoryId: null, onboardingChannelId: null, onboardingDm: true, onboardingRoles: { lane_gold: id(1) }, predictionsChannelId: null, weeklyChampionsChannelId: null, tierVoteChannelId: null, weeklyChallengeChannelId: null });
  });
});
