import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Discord Linked Roles: the values pushed for a player (from their /profile
 * card), the registered fields, the sealed grant, the flow's pure parts, and
 * the push itself against a stand-in Discord and database.
 */

const SESSION_SECRET = "b".repeat(64);
const CLIENT_ID = "123456789012345678";
Object.assign(process.env, {
  DATABASE_URL: "postgresql://x:y@localhost:5432/z",
  BOT_API_SECRET: "a".repeat(64),
  BOT_SESSION_SECRET: SESSION_SECRET,
  BOT_INTERNAL_URL: "http://bot:3100",
  DISCORD_CLIENT_ID: CLIENT_ID,
  DISCORD_CLIENT_SECRET: "c".repeat(32),
});

/** The `RoleConnection` and `ProfileCard` tables, in memory. */
const tables = vi.hoisted(() => ({
  grants: new Map<string, string>(),
  ids: new Map<string, string>(),
  slots: new Map<string, string>(),
  cards: new Map<string, { discordKey: string; accountId: string; public: boolean; showId: boolean; snapshot: unknown; snapshotAt: Date }>(),
}));
vi.mock("@/lib/db", () => ({
  databaseConfigured: () => true,
  db: () => ({
    roleConnection: {
      findUnique: async ({ where }: { where: { discordKey: string } }) => {
        const grant = tables.grants.get(where.discordKey);
        return grant === undefined ? null : { grant, discordId: tables.ids.get(where.discordKey) ?? null };
      },
      upsert: async ({ where, create }: { where: { discordKey: string }; create: { grant: string; discordId?: string } }) => {
        tables.grants.set(where.discordKey, create.grant);
        if (create.discordId) tables.ids.set(where.discordKey, create.discordId);
      },
      updateMany: async ({ where, data }: { where: { discordKey: string }; data: { grant: string } }) => {
        const hit = tables.grants.has(where.discordKey);
        if (hit) tables.grants.set(where.discordKey, data.grant);
        return { count: Number(hit) };
      },
      deleteMany: async ({ where }: { where: { discordKey: string } }) => {
        tables.ids.delete(where.discordKey);
        return { count: Number(tables.grants.delete(where.discordKey)) };
      },
    },
    profileCard: {
      findUnique: async ({ where }: { where: { discordKey: string } }) => tables.cards.get(where.discordKey) ?? null,
    },
    linkedRoleSlot: {
      findMany: async () => [...tables.slots].map(([key, roleId]) => ({ key, roleId })),
      upsert: async ({ where, create }: { where: { key: string }; create: { roleId: string } }) => tables.slots.set(where.key, create.roleId),
    },
  }),
}));
vi.mock("@/lib/log", () => ({ log: async () => undefined, logError: async () => undefined }));

import { readableRank } from "@/lib/ranks";
import { seal } from "@/lib/bot/seal";
import type { ProfileSnapshot } from "@/lib/discord-profile/snapshot";
import {
  grantOf,
  grantUsable,
  joinTarget,
  linkedRoleAuthorizeUrl,
  linkedRoleTarget,
  LINKED_ROLE_CALLBACK,
  LINKED_ROLE_JOIN,
  LINKED_ROLE_PATH,
  openGrant,
  sealGrant,
} from "@/lib/linked-roles/discord";
import {
  LANE_CODES,
  mainLane,
  METADATA_SCHEMA,
  METADATA_TYPE,
  mythicPoints,
  plannedRoleKeys,
  PLATFORM_NAME,
  RANK_TIERS,
  rankTier,
  roleConnectionBody,
  roleMetadata,
} from "@/lib/linked-roles/metadata";
import { linkedRolePending, openLinkedRolePending } from "@/lib/linked-roles/pending";
import { dropLinkedRole, joinAndPushLinkedRole, laneOf, pushLinkedRole, syncLinkedRole } from "@/lib/linked-roles/store";
import { botConfig, type BotConfig } from "@/lib/bot/config";

const hero = (slug: string | null, matches: number, wins = Math.floor(matches / 2)) => ({ slug, name: slug ?? "New", image: null, matches, wins });

function snapshot(over: Partial<ProfileSnapshot> = {}): ProfileSnapshot {
  return {
    v: 1,
    name: "Leo",
    avatar: null,
    roleId: 12345678,
    zoneId: 2001,
    country: "FR",
    level: 80,
    rankLevel: 166,
    rankMaxLevel: 170,
    season: 38,
    matches: 200,
    wins: 113,
    full: true,
    mvp: 12,
    heroes: [hero("fanny", 60), hero("lancelot", 40), hero("layla", 30)],
    ...over,
  };
}

const lanes: Record<string, "Gold" | "Exp" | "Mid" | "Jungle" | "Roam"> = { fanny: "Jungle", lancelot: "Jungle", layla: "Gold", tigreal: "Roam", eudora: "Mid" };
const testLaneOf = (slug: string) => lanes[slug] ?? null;

describe("linked role values", () => {
  it("climbs the rank ladder one step per rank, then by Mythic points", () => {
    expect(rankTier(0)).toBeNull();
    expect(rankTier(1)).toBe(1);
    expect(rankTier(10)).toBe(1);
    expect(rankTier(11)).toBe(2);
    expect(rankTier(45)).toBe(3);
    expect(rankTier(46)).toBe(4);
    expect(rankTier(76)).toBe(5);
    expect(rankTier(135)).toBe(6);
    expect(rankTier(136)).toBe(7);
    expect(rankTier(136 + 25)).toBe(8);
    expect(rankTier(136 + 50)).toBe(9);
    expect(rankTier(136 + 99)).toBe(9);
    expect(rankTier(136 + 100)).toBe(10);
    expect(rankTier(1000)).toBe(10);
  });

  it("names the same rank as the card for every rank_level", () => {
    for (let level = 1; level <= 400; level++) expect(RANK_TIERS[rankTier(level)! - 1]).toBe(readableRank(level).key);
  });

  it("counts Mythic points from Mythic only", () => {
    expect(mythicPoints(0)).toBeNull();
    expect(mythicPoints(120)).toBe(0);
    expect(mythicPoints(136)).toBe(0);
    expect(mythicPoints(166)).toBe(30);
  });

  it("finds the lane most matches went to, from the heroes the site knows", () => {
    expect(mainLane(snapshot().heroes, testLaneOf)).toBe(LANE_CODES.Jungle);
    expect(mainLane([hero("layla", 30), hero("fanny", 20), hero("lancelot", 15)], testLaneOf)).toBe(LANE_CODES.Jungle);
    expect(mainLane([hero("layla", 30), hero("eudora", 20)], testLaneOf)).toBe(LANE_CODES.Gold);
    // A tie goes to the first lane of the list, the same every time.
    expect(mainLane([hero("eudora", 20), hero("layla", 20)], testLaneOf)).toBe(LANE_CODES.Gold);
    expect(mainLane([hero(null, 50), hero("unknown", 10)], testLaneOf)).toBeNull();
    expect(mainLane([], testLaneOf)).toBeNull();
  });

  it("reads the lanes from the site's hero sheets", () => {
    expect(laneOf("fanny")).toBe("Jungle");
    expect(laneOf("not-a-hero")).toBeNull();
  });

  it("maps a card to strings of integers", () => {
    expect(roleMetadata(snapshot(), testLaneOf)).toEqual({ rank_tier: "8", mythic_points: "30", main_lane: "4", season_matches: "200", win_rate: "56" });
  });

  it("leaves out what is not known rather than guessing", () => {
    // No rank read, all-seasons figures only, no known hero.
    expect(roleMetadata(snapshot({ rankLevel: 0, season: null, heroes: [hero(null, 3)] }), testLaneOf)).toEqual({});
    // A season without a match: no win rate.
    expect(roleMetadata(snapshot({ matches: 0, wins: 0, heroes: [] }), testLaneOf)).toEqual({ rank_tier: "8", mythic_points: "30", season_matches: "0" });
  });

  it("shows the in-game name only on a public card, and nothing for a missing or old card", () => {
    const now = Date.UTC(2026, 11, 17);
    const card = { public: false, snapshot: snapshot(), snapshotAt: new Date(now - 3_600_000) };
    expect(roleConnectionBody(card, testLaneOf, now)).toEqual({ platform_name: PLATFORM_NAME, metadata: roleMetadata(snapshot(), testLaneOf) });
    expect(roleConnectionBody({ ...card, public: true }, testLaneOf, now).platform_username).toBe("Leo");
    expect(roleConnectionBody(null, testLaneOf, now)).toEqual({ platform_name: PLATFORM_NAME, metadata: {} });
    expect(roleConnectionBody({ ...card, snapshotAt: new Date(now - 31 * 86_400_000) }, testLaneOf, now)).toEqual({ platform_name: PLATFORM_NAME, metadata: {} });
    expect(roleConnectionBody({ ...card, snapshot: null }, testLaneOf, now).metadata).toEqual({});
  });
});

describe("official server roles", () => {
  it("plans one rank role from Epic up and one lane role, from the same values", () => {
    expect(plannedRoleKeys(roleMetadata(snapshot(), testLaneOf))).toEqual(["rank_honor", "lane_jungle"]);
    expect(plannedRoleKeys({ rank_tier: "5", main_lane: "1" })).toEqual(["rank_epic", "lane_gold"]);
    expect(plannedRoleKeys({ rank_tier: "10" })).toEqual(["rank_immortal"]);
    // Below Epic, no rank role; no values, no role at all.
    expect(plannedRoleKeys({ rank_tier: "4", main_lane: "5" })).toEqual(["lane_roam"]);
    expect(plannedRoleKeys({})).toEqual([]);
  });

  it("only plans roles of the bot's fixed set", () => {
    const source = readFileSync(join(process.cwd(), "bot/src/managers/linked-roles.ts"), "utf8");
    const botKeys = new Set([...source.matchAll(/key: "([a-z_]+)"/g)].map((m) => m[1]));
    const planned = new Set<string>();
    for (let tier = 1; tier <= 10; tier++) for (let lane = 1; lane <= 5; lane++) plannedRoleKeys({ rank_tier: String(tier), main_lane: String(lane) }).forEach((k) => planned.add(k));
    expect([...planned].sort()).toEqual([...botKeys].sort());
  });
});

describe("registered fields", () => {
  it("stays within Discord's limits", () => {
    expect(METADATA_SCHEMA.length).toBeLessThanOrEqual(5);
    for (const f of METADATA_SCHEMA) {
      expect(f.key).toMatch(/^[a-z0-9_]{1,50}$/);
      expect(Object.values(METADATA_TYPE)).toContain(f.type);
      expect(f.name.length).toBeGreaterThan(0);
      expect(f.name.length).toBeLessThanOrEqual(100);
      expect(f.description.length).toBeGreaterThan(0);
      expect(f.description.length).toBeLessThanOrEqual(200);
      // English only, like the rest of the bot.
      expect(f).not.toHaveProperty("name_localizations");
      expect(f).not.toHaveProperty("description_localizations");
    }
  });

  it("has a field for every value pushed, and pushes a value for every field", () => {
    expect(METADATA_SCHEMA.map((f) => f.key).sort()).toEqual(Object.keys(roleMetadata(snapshot(), testLaneOf)).sort());
    // The lane is a code: only "equal" makes sense on it.
    expect(METADATA_SCHEMA.find((f) => f.key === "main_lane")?.type).toBe(METADATA_TYPE.INTEGER_EQUAL);
  });
});

describe("linked role grant and flow", () => {
  const now = Date.UTC(2026, 11, 17);
  const answer = { access_token: "acc", refresh_token: "ref", expires_in: 604_800, scope: "identify role_connections.write", token_type: "Bearer" };

  it("keeps the grant only with role_connections.write", () => {
    expect(grantOf(answer, now)).toEqual({ access: "acc", refresh: "ref", exp: now / 1000 + 604_800 });
    expect(grantOf({ ...answer, scope: "identify" }, now)).toBeNull();
    expect(grantOf({ ...answer, refresh_token: undefined }, now)).toBeNull();
    expect(grantOf(null, now)).toBeNull();
  });

  it("seals the grant for its own purpose only", () => {
    const grant = grantOf(answer, now)!;
    const sealed = sealGrant(SESSION_SECRET, grant, now);
    expect(sealed).not.toContain("ref");
    expect(openGrant(SESSION_SECRET, sealed, now)).toEqual(grant);
    expect(openGrant("x".repeat(64), sealed, now)).toBeNull();
    expect(openGrant(SESSION_SECRET, seal(SESSION_SECRET, "gameToken", grant, 3600, now), now)).toBeNull();
    expect(openGrant(SESSION_SECRET, sealed, now + 181 * 86_400_000)).toBeNull();
  });

  it("renews an access token a minute before its end", () => {
    const grant = { access: "a", refresh: "r", exp: now / 1000 + 120 };
    expect(grantUsable(grant, now)).toBe(true);
    expect(grantUsable(grant, now + 61_000)).toBe(false);
  });

  it("asks Discord for identify and role_connections.write, with PKCE", () => {
    const url = new URL(linkedRoleAuthorizeUrl({ clientId: CLIENT_ID, redirectUri: `https://mlbbdex.com${LINKED_ROLE_CALLBACK}`, state: "st", challenge: "ch" }));
    expect(url.searchParams.get("scope")).toBe("identify role_connections.write");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe("https://mlbbdex.com/api/discord/linked-role/callback");
  });

  it("lands on the account page's Discord card, in a site language", () => {
    expect(linkedRoleTarget("fr", "ok")).toBe("/fr/account?linkedRole=ok#discord-card");
    expect(linkedRoleTarget("xx", "link")).toBe("/en/account?linkedRole=link#discord-card");
    expect(linkedRoleTarget(undefined, "failed")).toBe("/en/account?linkedRole=failed#discord-card");
    expect(linkedRoleTarget("it", "outside")).toBe("/it/account?linkedRole=outside#discord-card");
  });

  it("asks for guilds.join too when joining, on the same callback", () => {
    const url = new URL(linkedRoleAuthorizeUrl({ clientId: CLIENT_ID, redirectUri: `https://mlbbdex.com${LINKED_ROLE_CALLBACK}`, state: "st", challenge: "ch", join: true }));
    expect(url.searchParams.get("scope")).toBe("identify guilds.join role_connections.write");
    expect(url.searchParams.get("redirect_uri")).toBe("https://mlbbdex.com/api/discord/linked-role/callback");
    // The exchange cookie, scoped to the linked role routes, reaches the join route.
    expect(LINKED_ROLE_JOIN.startsWith(`${LINKED_ROLE_PATH}/`)).toBe(true);
  });

  it("joining lands in the server once pushed, else on the account page", () => {
    const GUILD = "777777777777777777";
    expect(joinTarget("fr", "ok", GUILD)).toBe(`https://discord.com/channels/${GUILD}`);
    expect(joinTarget("fr", "ok", null)).toBe("/fr/account?linkedRole=ok#discord-card");
    expect(joinTarget("fr", "ok", "../evil")).toBe("/fr/account?linkedRole=ok#discord-card");
    expect(joinTarget("it", "empty", GUILD)).toBe("/it/account?linkedRole=joined#discord-card");
    for (const outcome of ["outside", "none", "failed"] as const) {
      expect(joinTarget("es", outcome, GUILD)).toBe("/es/account?linkedRole=joinFailed#discord-card");
    }
  });

  it("keeps the join mark sealed with the state", () => {
    const pending = linkedRolePending({ state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr", join: true });
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", pending, 600))?.join).toBe(true);
    const plain = linkedRolePending({ state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr" });
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", plain, 600))?.join).toBeUndefined();
    // A forged cookie (another secret) opens to nothing.
    expect(openLinkedRolePending(SESSION_SECRET, seal("x".repeat(64), "oauth", pending, 600))).toBeNull();
  });

  it("never reads a login's exchange as this flow's", () => {
    const pending = linkedRolePending({ state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr" });
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", pending, 600))).toEqual(pending);
    const login = { state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr", next: "account" };
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", login, 600))).toBeNull();
  });
});

describe("pushing to Discord, official server only", () => {
  const KEY = "k".repeat(24);
  const USER_ID = "555555555555555555";
  const ROLE = "666666666666666666";
  const config = botConfig() as BotConfig;
  type Call = { url: string; method: string; auth: string | null; body: unknown };
  let calls: Call[];
  let discord: { token: () => Response; put: () => Response; me: () => Response; bot: (body: { want: string[] }) => Response };
  const to = (part: string) => calls.filter((c) => c.url.includes(part));

  beforeEach(() => {
    tables.grants.clear();
    tables.ids.clear();
    tables.cards.clear();
    tables.slots.clear();
    calls = [];
    discord = {
      token: () => Response.json({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 604_800, scope: "role_connections.write identify" }),
      put: () => Response.json({}),
      me: () => Response.json({ id: USER_ID, username: "leo" }),
      bot: () => Response.json({ member: true, roles: { rank_honor: ROLE }, added: 1, removed: 0 }),
    };
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : null;
      calls.push({ url, method: init.method ?? "GET", auth: new Headers(init.headers).get("authorization"), body });
      if (url.endsWith("/oauth2/token")) return discord.token();
      if (url.endsWith("/users/@me")) return discord.me();
      if (url.startsWith("http://bot:3100/internal/linked-roles")) return discord.bot(body);
      return discord.put();
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const keep = (exp: number, id: string | null = USER_ID) => {
    tables.grants.set(KEY, sealGrant(SESSION_SECRET, { access: "old-access", refresh: "old-refresh", exp }));
    if (id) tables.ids.set(KEY, id);
  };
  const later = () => Math.floor(Date.now() / 1000) + 3600;
  const expired = () => Math.floor(Date.now() / 1000) - 10;
  const linkCardHere = () =>
    tables.cards.set(KEY, { discordKey: KEY, accountId: "12345678-2001", public: true, showId: true, snapshot: snapshot(), snapshotAt: new Date() });

  it("does nothing for a member who never went through the flow", async () => {
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    expect(calls).toEqual([]);
  });

  it("has the bot set the official server's roles, then pushes the values", async () => {
    keep(later());
    linkCardHere();
    expect(await pushLinkedRole(config, KEY)).toBe("ok");
    expect(to("/internal/linked-roles")[0].body).toEqual({ user: USER_ID, want: ["rank_honor", "lane_jungle"], roles: {} });
    // The ids the bot answered are remembered for next time.
    expect(tables.slots.get("rank_honor")).toBe(ROLE);
    const put = to("/role-connection")[0];
    expect(put).toMatchObject({ url: `https://discord.com/api/v10/users/@me/applications/${CLIENT_ID}/role-connection`, method: "PUT", auth: "Bearer old-access" });
    expect(put.body).toMatchObject({ platform_name: "MLBBDex", platform_username: "Leo", metadata: { rank_tier: "8", main_lane: "4" } });
  });

  it("pushes nothing for someone outside the official server, and removes the connection", async () => {
    keep(later());
    linkCardHere();
    discord.bot = () => Response.json({ member: false, roles: {}, added: 0, removed: 0 });
    expect(await pushLinkedRole(config, KEY)).toBe("outside");
    expect(to("/role-connection").map((c) => c.method)).toEqual(["DELETE"]);
    // Kept: joining the server later, the next refresh pushes.
    expect(tables.grants.has(KEY)).toBe(true);
  });

  it("never asks the bot to add the member outside the join flow", async () => {
    keep(later());
    linkCardHere();
    await pushLinkedRole(config, KEY);
    expect(to("/internal/linked-roles")[0].body).not.toHaveProperty("join");
  });

  it("joining: the bot adds the member with their token, then the values are pushed", async () => {
    const GUILD = "777777777777777777";
    keep(later());
    linkCardHere();
    discord.bot = () => Response.json({ member: true, roles: { rank_honor: ROLE }, added: 2, removed: 0, joined: true, guild: GUILD });
    expect(await joinAndPushLinkedRole(config, KEY)).toEqual({ outcome: "ok", guild: GUILD });
    expect(to("/internal/linked-roles")[0].body).toEqual({ user: USER_ID, want: ["rank_honor", "lane_jungle"], roles: {}, join: "old-access" });
    expect(to("/role-connection").map((c) => c.method)).toEqual(["PUT"]);
  });

  it("joining: not added (refused, or an older bot) is outside, nothing pushed", async () => {
    keep(later());
    linkCardHere();
    discord.bot = () => Response.json({ member: false, roles: {}, added: 0, removed: 0, joined: false, guild: "777777777777777777" });
    expect(await joinAndPushLinkedRole(config, KEY)).toMatchObject({ outcome: "outside" });
    expect(to("/role-connection").map((c) => c.method)).toEqual(["DELETE"]);
    discord.bot = () => Response.json({ member: true, roles: {}, added: 0, removed: 0 });
    expect(await joinAndPushLinkedRole(config, KEY)).toEqual({ outcome: "ok", guild: null });
  });

  it("changes nothing when the bot cannot tell (down, or no official server)", async () => {
    keep(later());
    linkCardHere();
    discord.bot = () => Response.json({ error: "no_support_guild" }, { status: 404 });
    expect(await pushLinkedRole(config, KEY)).toBe("failed");
    expect(to("/role-connection")).toEqual([]);
  });

  it("renews an expired access token first, and keeps the new refresh token", async () => {
    keep(expired());
    expect(await pushLinkedRole(config, KEY)).toBe("empty");
    expect(calls[0].body).toMatchObject({ grant_type: "refresh_token", refresh_token: "old-refresh", client_id: CLIENT_ID });
    expect(to("/internal/linked-roles")[0].body).toMatchObject({ want: [] });
    expect(to("/role-connection")[0]).toMatchObject({ auth: "Bearer new-access", body: { platform_name: "MLBBDex", metadata: {} } });
    expect(openGrant(SESSION_SECRET, tables.grants.get(KEY))?.refresh).toBe("new-refresh");
  });

  it("takes the roles away and forgets a grant Discord no longer honours", async () => {
    keep(expired());
    discord.token = () => Response.json({ error: "invalid_grant" }, { status: 400 });
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    expect(to("/internal/linked-roles").map((c) => c.body)).toEqual([{ user: USER_ID, want: [], roles: {} }]);
    expect(tables.grants.has(KEY)).toBe(false);

    calls = [];
    keep(later());
    linkCardHere();
    discord.put = () => Response.json({ message: "401: Unauthorized" }, { status: 401 });
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    // Given with the card's values, then taken back once Discord refused the connection.
    expect(to("/internal/linked-roles").map((c) => (c.body as { want: string[] }).want)).toEqual([["rank_honor", "lane_jungle"], []]);
    expect(tables.grants.has(KEY)).toBe(false);
  });

  it("unlinking with a dead token still takes the roles away, by the stored id", async () => {
    keep(expired());
    discord.token = () => Response.json({ error: "invalid_grant" }, { status: 400 });
    discord.me = () => Response.json({ message: "401: Unauthorized" }, { status: 401 });
    await dropLinkedRole(KEY);
    expect(to("/internal/linked-roles").map((c) => c.body)).toEqual([{ user: USER_ID, want: [], roles: {} }]);
    expect(to("/users/@me")).toEqual([]);
    expect(tables.grants.has(KEY)).toBe(false);
  });

  it("keeps a retired grant until the bot has taken the roles away, then the chores finish it", async () => {
    keep(expired());
    discord.token = () => Response.json({ error: "invalid_grant" }, { status: 400 });
    discord.bot = () => Response.json({ error: "down" }, { status: 503 });
    await dropLinkedRole(KEY);
    expect(tables.grants.get(KEY)).toBe("");
    expect(tables.ids.get(KEY)).toBe(USER_ID);

    // The next attempt (a push, or the chores) takes them away and lets the row go.
    discord.bot = () => Response.json({ member: true, roles: {}, added: 0, removed: 2 });
    await dropLinkedRole(KEY);
    expect(tables.grants.has(KEY)).toBe(false);
  });

  it("takes the roles away, removes the connection and forgets the grant when the card goes", async () => {
    keep(later());
    await dropLinkedRole(KEY);
    expect(to("/internal/linked-roles")[0].body).toMatchObject({ user: USER_ID, want: [] });
    expect(to("/role-connection").map((c) => c.method)).toEqual(["DELETE"]);
    expect(tables.grants.has(KEY)).toBe(false);
  });

  it("never throws from the background sync, Discord down or not", async () => {
    keep(later());
    vi.stubGlobal("fetch", async () => {
      throw new Error("network down");
    });
    await expect(syncLinkedRole(KEY)).resolves.toBeUndefined();
    await expect(dropLinkedRole(KEY)).resolves.toBeUndefined();
  });
});
