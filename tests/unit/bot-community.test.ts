import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The official server's community data on the site: the pure shapes
 * (`@/lib/bot/community`), and the bot's real client (`CommunityApi`, from
 * `bot/src/site/community`) talking to the real signed routes through a
 * fetch that dispatches to them, over a database kept in memory. A field
 * the bot sends and the site refuses, or an answer the bot cannot read,
 * fails here.
 */

const SECRET = "a".repeat(64);
const GUILD = "111111111111111111";
const LEFT_GUILD = "111111111111111112";
const OTHER_GUILD = "111111111111111113";
const CHANNEL = "333333333333333331";
const CATEGORY = "333333333333333332";
const AUTHOR = "222222222222222221";
const MEMBER = "222222222222222222";
const ROLE = "555555555555555551";

Object.assign(process.env, {
  DATABASE_URL: "postgresql://x:y@localhost:5432/z",
  BOT_API_SECRET: SECRET,
  BOT_SESSION_SECRET: "b".repeat(64),
  BOT_INTERNAL_URL: "http://bot:3100",
  DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "c".repeat(32),
});

type Settings = Record<string, unknown>;
type Post = Record<string, unknown> & { messageId: string; guildId: string; createdAt: Date };
const store = vi.hoisted(() => ({ settings: new Map<string, Settings>(), posts: [] as Post[], credits: [] as { messageId: string; authorId: string }[], active: "" }));
vi.mock("@/lib/db", () => {
  const guilds: Record<string, { leftAt: Date | null }> = {
    "111111111111111111": { leftAt: null },
    "111111111111111112": { leftAt: new Date() },
    "111111111111111113": { leftAt: null },
  };
  const pick = (row: Settings | undefined) =>
    row
      ? {
          lfgChannelId: row.lfgChannelId ?? null,
          lfgVoiceCategoryId: row.lfgVoiceCategoryId ?? null,
          onboardingChannelId: row.onboardingChannelId ?? null,
          onboardingDm: row.onboardingDm ?? false,
          onboardingRoles: row.onboardingRoles ?? null,
        }
      : null;
  const db = {
    guild: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const guild = guilds[where.id];
        return guild ? { ...guild, settings: pick(store.settings.get(where.id)) } : null;
      }),
    },
    guildSettings: {
      findMany: vi.fn(async ({ where, select }: { where: Record<string, unknown>; select: Record<string, boolean> }) => {
        const field = Object.keys(select).find((k) => k !== "guildId")!;
        expect(where).toMatchObject({ [field]: { not: null }, guild: { leftAt: null } });
        return [...store.settings].filter(([id, row]) => row[field] && !guilds[id]!.leftAt).map(([guildId, row]) => ({ guildId, [field]: row[field] }));
      }),
      upsert: vi.fn(async ({ where, create, update }: { where: { guildId: string }; create: Settings; update: Settings }) => {
        const current = store.settings.get(where.guildId);
        const next = current ? { ...current, ...update } : { ...create };
        store.settings.set(where.guildId, next);
        return pick(next);
      }),
    },
    dailyResult: { findFirst: vi.fn(async ({ where }: { where: { discordUserId: { in: string[] } } }) => (where.discordUserId.in.includes(store.active) ? { day: "2026-12-17" } : null)) },
    prediction: { findFirst: vi.fn(async () => null) },
    lfgCredit: {
      createMany: vi.fn(async ({ data }: { data: { messageId: string; authorId: string }[] }) => {
        const fresh = data.filter((d) => !store.credits.some((c) => c.messageId === d.messageId));
        store.credits.push(...fresh);
        return { count: fresh.length };
      }),
    },
    lfgPost: {
      findMany: vi.fn(async ({ where }: { where: { guildId: string } }) => store.posts.filter((p) => p.guildId === where.guildId && !guilds[p.guildId]!.leftAt)),
      findUnique: vi.fn(async ({ where }: { where: { messageId: string } }) => store.posts.find((p) => p.messageId === where.messageId) ?? null),
      count: vi.fn(async ({ where }: { where: { guildId: string } }) => store.posts.filter((p) => p.guildId === where.guildId).length),
      upsert: vi.fn(async ({ where, create, update }: { where: { messageId: string }; create: Post; update: Post }) => {
        const i = store.posts.findIndex((p) => p.messageId === where.messageId);
        if (i < 0) store.posts.push({ ...create, createdAt: new Date() });
        else store.posts[i] = { ...store.posts[i]!, ...update };
      }),
      deleteMany: vi.fn(async ({ where }: { where: { guildId: string; messageId: string } }) => {
        const before = store.posts.length;
        store.posts = store.posts.filter((p) => !(p.guildId === where.guildId && p.messageId === where.messageId));
        return { count: before - store.posts.length };
      }),
    },
  };
  return { databaseConfigured: () => true, db: () => db };
});

const { communityInput, communityView, communityWrite, lfgPostInput, lfgSaveInput, lfgView } = await import("@/lib/bot/community");
type LfgRow = import("@/lib/bot/community").LfgRow;
const communityRoute = await import("@/app/api/bot/guilds/[id]/community/route");
const lfgRoute = await import("@/app/api/bot/guilds/[id]/lfg/route");
const channelsRoute = await import("@/app/api/bot/community/channels/route");
const { CommunityApi, eventTargetsOf } = await import("../../bot/src/site/community");
const { requestJson } = await import("../../bot/src/site/http");
const { signedHeaders } = await import("../../bot/src/security/signing");

const BASE = "http://mlbb:3001";
let address = 0;

/** The site's routes behind a fetch, as the bot's client sees them. */
async function siteFetch(input: string, init?: RequestInit): Promise<Response> {
  const url = new URL(input);
  address += 1;
  // A second per call: two identical calls never sign the same bytes (the site refuses a replay).
  vi.setSystemTime(Date.now() + 1000);
  const headers = new Headers(init?.headers);
  headers.set("x-forwarded-for", `203.0.113.${address % 250}`);
  const request = new Request(url, { method: init?.method, headers, body: init?.body });
  if (url.pathname === "/api/bot/community/channels") return channelsRoute.GET(request);
  const match = /^\/api\/bot\/guilds\/(\d+)\/(community|lfg)$/.exec(url.pathname);
  if (!match) return new Response("{}", { status: 404 });
  const params = { params: Promise.resolve({ id: match[1]! }) };
  const route = match[2] === "community" ? communityRoute : lfgRoute;
  return init?.method === "POST" ? route.POST(request, params) : route.GET(request, params);
}

/** The bot's signed request (`SiteClient.request`, which also pulls discord.js types, not installed for the site). */
const requester = {
  request<T>(method: "GET" | "POST", path: string, schema: import("zod").ZodType<T>, body?: unknown): Promise<T> {
    const raw = body === undefined ? "" : JSON.stringify(body);
    return requestJson(siteFetch, `${BASE}${path}`, schema, {
      method,
      headers: { accept: "application/json", ...(raw ? { "content-type": "application/json" } : {}), ...signedHeaders(SECRET, method, path, raw) },
      ...(raw ? { body: raw } : {}),
    });
  },
};
const api = () => new CommunityApi(requester);

const botPost = (over: Record<string, unknown> = {}) => ({
  messageId: "444444444444444441",
  guildId: GUILD,
  channelId: CHANNEL,
  authorId: AUTHOR,
  mode: "ranked",
  rank: "epic",
  lane: null,
  slots: 2,
  note: "chill games 🎮",
  members: [{ id: AUTHOR, badge: ROLE }],
  voiceChannelId: null,
  expiresAt: 1_800_000_000_000,
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  store.settings.clear();
  store.posts = [];
});

describe("pure shapes", () => {
  it("defaults when a server never saved anything, and drops an unreadable role map", () => {
    expect(communityView(null)).toEqual({
      lfgChannelId: null,
      lfgVoiceCategoryId: null,
      onboardingChannelId: null,
      onboardingDm: false,
      onboardingRoles: {},
      predictionsChannelId: null,
      weeklyChampionsChannelId: null,
      tierVoteChannelId: null,
      weeklyChallengeChannelId: null,
    });
    expect(communityView({ lfgChannelId: null, lfgVoiceCategoryId: null, onboardingChannelId: null, onboardingDm: true, onboardingRoles: { "BAD KEY": 1 } }).onboardingRoles).toEqual({});
  });

  it("writes only the fields sent", () => {
    expect(communityWrite(communityInput.parse({ lfgChannelId: null, onboardingDm: true }))).toEqual({ lfgChannelId: null, onboardingDm: true });
  });

  it("refuses extra fields, bad ids and role keys", () => {
    for (const body of [{ other: 1 }, { lfgChannelId: "12" }, { onboardingRoles: { "lane gold": ROLE } }, { onboardingRoles: { lane_gold: "x" } }]) {
      expect(communityInput.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it("checks a post: slots, members, note", () => {
    const post: Record<string, unknown> = botPost();
    delete post.guildId;
    expect(lfgPostInput.safeParse(post).success).toBe(true);
    expect(lfgPostInput.safeParse({ ...post, slots: 5 }).success).toBe(false);
    expect(lfgPostInput.safeParse({ ...post, members: [] }).success).toBe(false);
    expect(lfgPostInput.safeParse({ ...post, note: "x".repeat(241) }).success).toBe(false);
    expect(lfgSaveInput.safeParse({ closed: "444444444444444441" }).success).toBe(true);
    expect(lfgView({ ...(post as unknown as LfgRow), members: "nope", expiresAt: new Date() })).toBeNull();
  });
});

describe("the bot's client against the routes", () => {
  it("reads defaults, then saves channels and remembered roles", async () => {
    const client = api();
    expect(await client.settings(GUILD)).toMatchObject({ lfgChannelId: null, onboardingDm: false });
    expect(await client.update(GUILD, { lfgChannelId: CHANNEL, lfgVoiceCategoryId: CATEGORY })).toMatchObject({ lfgChannelId: CHANNEL, lfgVoiceCategoryId: CATEGORY });
    const saved = await client.update(GUILD, { onboardingRoles: { lane_gold: ROLE } });
    expect(saved).toMatchObject({ lfgChannelId: CHANNEL, onboardingRoles: { lane_gold: ROLE } });
    expect(await api().settings(GUILD)).toEqual(saved);
  });

  it("refuses a server the bot left", async () => {
    await expect(api().update(LEFT_GUILD, { onboardingDm: true })).rejects.toThrow();
  });

  it("keeps open posts until they close, per server", async () => {
    const client = api();
    await client.lfgSave(botPost());
    expect(store.credits).toEqual([]);
    // A joiner with no activity of their own (an alt) earns nothing.
    await client.lfgSave(botPost({ members: [{ id: AUTHOR, badge: ROLE }, { id: MEMBER, badge: null }] }));
    expect(store.credits).toEqual([]);
    store.active = MEMBER;
    await client.lfgSave(botPost({ members: [{ id: AUTHOR, badge: ROLE }, { id: MEMBER, badge: null }] }));
    await client.lfgSave(botPost({ members: [{ id: AUTHOR, badge: ROLE }, { id: MEMBER, badge: null }] }));
    // A group that players joined is credited to its author once, for the levels.
    expect(store.credits).toEqual([expect.objectContaining({ messageId: "444444444444444441", authorId: AUTHOR })]);
    const listed = await client.lfgList(GUILD);
    expect(listed).toEqual([botPost({ members: [{ id: AUTHOR, badge: ROLE }, { id: MEMBER, badge: null }] })]);
    expect(await client.lfgList(OTHER_GUILD)).toEqual([]);
    // Another server cannot take over a post by its message id.
    await expect(client.lfgSave(botPost({ guildId: OTHER_GUILD }))).rejects.toThrow();
    await client.lfgClose(GUILD, "444444444444444441");
    expect(await client.lfgList(GUILD)).toEqual([]);
  });
});

describe("community event servers", () => {
  it("lists the servers with that event's channel, the bot still in them", async () => {
    await api().update(GUILD, { tierVoteChannelId: CHANNEL });
    await api().update("111111111111111113", { predictionsChannelId: CHANNEL });
    store.settings.set("111111111111111112", { tierVoteChannelId: CHANNEL });
    expect(await eventTargetsOf(requester, "tierVoteChannelId")).toEqual([{ guildId: GUILD, channelId: CHANNEL }]);
    expect(await eventTargetsOf(requester, "predictionsChannelId")).toEqual([{ guildId: "111111111111111113", channelId: CHANNEL }]);
    expect(await eventTargetsOf(requester, "weeklyChallengeChannelId")).toEqual([]);
    await expect(eventTargetsOf(requester, "lfgChannelId" as never)).rejects.toThrow();
  });
});
