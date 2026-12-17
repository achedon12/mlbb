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
  cards: new Map<string, { discordKey: string; accountId: string; public: boolean; showId: boolean; snapshot: unknown; snapshotAt: Date }>(),
}));
vi.mock("@/lib/db", () => ({
  databaseConfigured: () => true,
  db: () => ({
    roleConnection: {
      findUnique: async ({ where }: { where: { discordKey: string } }) => {
        const grant = tables.grants.get(where.discordKey);
        return grant ? { grant } : null;
      },
      upsert: async ({ where, create }: { where: { discordKey: string }; create: { grant: string } }) => tables.grants.set(where.discordKey, create.grant),
      deleteMany: async ({ where }: { where: { discordKey: string } }) => ({ count: Number(tables.grants.delete(where.discordKey)) }),
    },
    profileCard: {
      findUnique: async ({ where }: { where: { discordKey: string } }) => tables.cards.get(where.discordKey) ?? null,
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
  linkedRoleAuthorizeUrl,
  linkedRoleTarget,
  LINKED_ROLE_CALLBACK,
  openGrant,
  sealGrant,
} from "@/lib/linked-roles/discord";
import {
  LANE_CODES,
  mainLane,
  METADATA_SCHEMA,
  METADATA_TYPE,
  mythicPoints,
  PLATFORM_NAME,
  RANK_TIERS,
  rankTier,
  roleConnectionBody,
  roleMetadata,
} from "@/lib/linked-roles/metadata";
import { linkedRolePending, openLinkedRolePending } from "@/lib/linked-roles/pending";
import { dropLinkedRole, laneOf, pushLinkedRole, syncLinkedRole } from "@/lib/linked-roles/store";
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

describe("registered fields", () => {
  it("stays within Discord's limits", () => {
    expect(METADATA_SCHEMA.length).toBeLessThanOrEqual(5);
    for (const f of METADATA_SCHEMA) {
      expect(f.key).toMatch(/^[a-z0-9_]{1,50}$/);
      expect(Object.values(METADATA_TYPE)).toContain(f.type);
      for (const name of [f.name, ...Object.values(f.name_localizations)]) expect(name.length).toBeLessThanOrEqual(100);
      for (const d of [f.description, ...Object.values(f.description_localizations)]) expect(d.length).toBeLessThanOrEqual(200);
      expect(Object.keys(f.name_localizations).sort()).toEqual(["es-ES", "fr", "id", "it"]);
      expect(Object.keys(f.description_localizations).sort()).toEqual(["es-ES", "fr", "id", "it"]);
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
  });

  it("never reads a login's exchange as this flow's", () => {
    const pending = linkedRolePending({ state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr" });
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", pending, 600))).toEqual(pending);
    const login = { state: "s".repeat(32), verifier: "v".repeat(43), locale: "fr", next: "account" };
    expect(openLinkedRolePending(SESSION_SECRET, seal(SESSION_SECRET, "oauth", login, 600))).toBeNull();
  });
});

describe("pushing to Discord", () => {
  const KEY = "k".repeat(24);
  const config = botConfig() as BotConfig;
  let calls: { url: string; method: string; auth: string | null; body: unknown }[];
  let discord: { token: () => Response; put: () => Response };

  beforeEach(() => {
    tables.grants.clear();
    tables.cards.clear();
    calls = [];
    discord = {
      token: () => Response.json({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 604_800, scope: "role_connections.write identify" }),
      put: () => Response.json({}),
    };
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : null;
      calls.push({ url, method: init.method ?? "GET", auth: new Headers(init.headers).get("authorization"), body });
      return url.endsWith("/oauth2/token") ? discord.token() : discord.put();
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const keep = (exp: number) => tables.grants.set(KEY, sealGrant(SESSION_SECRET, { access: "old-access", refresh: "old-refresh", exp }));
  const later = () => Math.floor(Date.now() / 1000) + 3600;

  it("does nothing for a member who never went through the flow", async () => {
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    expect(calls).toEqual([]);
  });

  it("pushes the card's values with the kept access token", async () => {
    keep(later());
    tables.cards.set(KEY, { discordKey: KEY, accountId: "12345678-2001", public: true, showId: true, snapshot: snapshot(), snapshotAt: new Date() });
    expect(await pushLinkedRole(config, KEY)).toBe("ok");
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ url: `https://discord.com/api/v10/users/@me/applications/${CLIENT_ID}/role-connection`, method: "PUT", auth: "Bearer old-access" });
    expect(calls[0].body).toMatchObject({ platform_name: "MLBBDex", platform_username: "Leo", metadata: { rank_tier: "8", main_lane: "4" } });
  });

  it("renews an expired access token first, and keeps the new refresh token", async () => {
    keep(Math.floor(Date.now() / 1000) - 10);
    expect(await pushLinkedRole(config, KEY)).toBe("empty");
    expect(calls[0].body).toMatchObject({ grant_type: "refresh_token", refresh_token: "old-refresh", client_id: CLIENT_ID });
    expect(calls[1]).toMatchObject({ auth: "Bearer new-access", body: { platform_name: "MLBBDex", metadata: {} } });
    expect(openGrant(SESSION_SECRET, tables.grants.get(KEY))?.refresh).toBe("new-refresh");
  });

  it("forgets a grant Discord no longer honours", async () => {
    keep(Math.floor(Date.now() / 1000) - 10);
    discord.token = () => Response.json({ error: "invalid_grant" }, { status: 400 });
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    expect(tables.grants.has(KEY)).toBe(false);

    keep(later());
    discord.put = () => Response.json({ message: "401: Unauthorized" }, { status: 401 });
    expect(await pushLinkedRole(config, KEY)).toBe("none");
    expect(tables.grants.has(KEY)).toBe(false);
  });

  it("clears the values and forgets the grant when the card goes", async () => {
    keep(later());
    await dropLinkedRole(KEY);
    expect(calls[0]).toMatchObject({ method: "PUT", body: { platform_name: "MLBBDex", metadata: {} } });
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
