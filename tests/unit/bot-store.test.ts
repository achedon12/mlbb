import { beforeEach, describe, expect, it, vi } from "vitest";

/** Statement counts with the database faked; the real queries run in tests/functional/bot-database.test.ts. */

const SECRET = "a".repeat(64);
Object.assign(process.env, {
  DATABASE_URL: "postgresql://x:y@localhost:5432/z",
  BOT_API_SECRET: SECRET,
  BOT_SESSION_SECRET: "b".repeat(64),
  BOT_INTERNAL_URL: "http://bot:3100",
  DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "c".repeat(32),
});

const fake = vi.hoisted(() => {
  const state = {
    statements: [] as string[],
    transactions: [] as unknown[][],
    settingsQuery: null as unknown,
    settingsRows: [] as unknown[],
    leftIds: [] as string[],
  };
  const raw = (strings: TemplateStringsArray) => {
    const text = strings.join("?").trim().split(/\s+/).slice(0, 3).join(" ");
    state.statements.push(text);
    return text;
  };
  const write = (model: string) => ({
    deleteMany: (args: unknown) => ({ model, deleteMany: args }),
    updateMany: (args: unknown) => ({ model, updateMany: args }),
  });
  const client = {
    $executeRaw: (strings: TemplateStringsArray, ...values: unknown[]) => ({ sql: raw(strings), full: strings.join("?"), values }),
    $transaction: async (ops: unknown[]) => {
      state.transactions.push(ops);
      // Raw statements report a row count, model writes `{ count }`.
      return ops.map((op) => (op && typeof op === "object" && "model" in op ? { count: 7 } : 7));
    },
    announcement: { findMany: async () => [{ id: 1, type: "patches" }] },
    guild: {
      findMany: async ({ where }: { where: { id?: { in: string[] } } }) => (where.id ? where.id.in : state.leftIds).map((id) => ({ id })),
      deleteMany: (args: unknown) => ({ model: "guild", deleteMany: args }),
    },
    dailyResult: write("dailyResult"),
    communityLevel: write("communityLevel"),
    lfgCredit: write("lfgCredit"),
    weeklyChallengeEntry: write("weeklyChallengeEntry"),
    weeklyChallenge: write("weeklyChallenge"),
    predictionPost: write("predictionPost"),
    communityTierPost: write("communityTierPost"),
    prediction: write("prediction"),
    commandLog: write("commandLog"),
    guildSettings: {
      updateMany: (args: unknown) => ({ updateMany: args }),
      findMany: async (args: unknown) => {
        state.settingsQuery = args;
        return state.settingsRows;
      },
    },
  };
  return { state, client };
});
vi.mock("@/lib/db", () => ({ databaseConfigured: () => true, db: () => fake.client }));

const { syncGuilds, dailyGuilds, purgeExpired, DAILY_PAGE, SYNC_CHUNK } = await import("@/lib/bot/guild-store");
const { recordDeliveries } = await import("@/lib/bot/delivery-store");
const { deliveriesBody } = await import("@/app/api/bot/deliveries/route");
const { GET: dailyGuildsRoute } = await import("@/app/api/bot/daily/guilds/route");
const { signedHeaders } = await import("@/lib/bot/signature");

const id = (n: number) => `1${String(n).padStart(17, "0")}`;

beforeEach(() => {
  fake.state.statements = [];
  fake.state.transactions = [];
  fake.state.settingsRows = [];
  fake.state.leftIds = [];
});

describe("guild sync", () => {
  it("writes a thousand servers per statement, plus one for the servers left", async () => {
    const guilds = Array.from({ length: 2 * SYNC_CHUNK + 1 }, (_, i) => ({ id: id(i), name: "x", icon: null, memberCount: 1 }));
    const result = await syncGuilds(true, [...guilds, guilds[0]]);
    expect(fake.state.transactions).toHaveLength(1);
    expect(fake.state.statements.filter((s) => s.startsWith("INSERT INTO"))).toHaveLength(3);
    expect(fake.state.statements.filter((s) => s.startsWith("UPDATE"))).toHaveLength(1);
    expect(result).toEqual({ synced: guilds.length, left: 7 });
  });

  it("marks nobody as left on a partial sync", async () => {
    await syncGuilds(false, [{ id: id(1), name: "x", icon: null, memberCount: 1 }]);
    expect(fake.state.statements).toEqual([expect.stringMatching(/^INSERT INTO/)]);
  });
});

describe("data of a server the bot left", () => {
  it("removes, in one transaction, every table kept for the server, the community ones included", async () => {
    fake.state.leftIds = [id(1), id(2)];
    const result = await purgeExpired(new Date("2026-12-18T00:00:00Z"));
    expect(result).toEqual({ guilds: 7, logs: 7 });
    expect(fake.state.transactions).toHaveLength(1);
    const ops = fake.state.transactions[0] as Record<string, unknown>[];
    const byGuild = { where: { guildId: { in: [id(1), id(2)] } } };
    for (const model of ["dailyResult", "communityLevel", "lfgCredit", "weeklyChallengeEntry", "weeklyChallenge", "predictionPost", "communityTierPost"]) {
      expect(ops).toContainEqual({ model, deleteMany: byGuild });
    }
    // A prediction is the tournament's: kept, without its server.
    expect(ops).toContainEqual({ model: "prediction", updateMany: { ...byGuild, data: { guildId: null } } });
    expect(ops).not.toContainEqual(expect.objectContaining({ model: "prediction", deleteMany: expect.anything() }));
    // The one-off records naming the server (`weekly:<id>:<week>`, `role:weekly:<id>`, `recap:<id>:<week>`).
    const records = ops.find((op) => typeof op.full === "string" && op.full.includes('"CommunityRecord"'));
    expect(records).toMatchObject({ values: [[id(1), id(2)]] });
    expect(records?.full).toMatch(/string_to_array\("key", ':'\) &&/);
    // The server itself last but one (its cascades), the command log's own 90 days last.
    expect(ops.at(-2)).toEqual({ model: "guild", deleteMany: { where: { id: { in: [id(1), id(2)] } } } });
    expect(ops.at(-1)).toMatchObject({ model: "commandLog" });
  });
});

describe("delivery reports", () => {
  it("stores a batch in one insert, and one failing update per type", async () => {
    const stored = await recordDeliveries([
      { announcementId: 1, guildId: id(1), status: "sent" },
      { announcementId: 1, guildId: id(2), status: "forbidden" },
      { announcementId: 1, guildId: id(3), status: "forbidden" },
      { announcementId: 2, guildId: id(4), status: "sent" },
    ]);
    expect(stored).toBe(3);
    expect(fake.state.statements.filter((s) => s.startsWith("INSERT INTO"))).toHaveLength(1);
    const ops = fake.state.transactions[0];
    expect(ops).toHaveLength(2);
    expect(ops[1]).toEqual({ updateMany: { where: { guildId: { in: [id(2), id(3)] } }, data: { patchesFailing: true } } });
  });

  it("reads announcement ids sent as numbers or as the bot's strings", () => {
    const report = { guildId: id(1), status: "sent" };
    expect(deliveriesBody.parse([{ ...report, announcementId: "12" }])[0].announcementId).toBe(12);
    expect(deliveriesBody.parse([{ ...report, announcementId: 12 }])[0].announcementId).toBe(12);
    expect(deliveriesBody.safeParse([{ ...report, announcementId: "1e3" }]).success).toBe(false);
    expect(deliveriesBody.safeParse([{ ...report, announcementId: "0" }]).success).toBe(false);
  });
});

describe("daily servers by hour", () => {
  const call = (query: string) => {
    const path = `/api/bot/daily/guilds${query}`;
    return dailyGuildsRoute(new Request(`http://mlbb:3001${path}`, { headers: signedHeaders(SECRET, "GET", path, "") }));
  };

  it("reads one hour's servers with a daily channel, paged by id", async () => {
    fake.state.settingsRows = Array.from({ length: DAILY_PAGE + 1 }, (_, i) => ({
      guildId: id(i),
      dailyMlbbdleChannelId: null,
      dailyQuizChannelId: id(9), dailyPickBanChannelId: null, dailyDraftSpyChannelId: null, dailyExactGoldChannelId: null,
    }));
    const page = await dailyGuilds(7, id(0));
    expect(fake.state.settingsQuery).toMatchObject({
      where: { dailyHourUtc: 7, guild: { leftAt: null }, guildId: { gt: id(0) } },
      orderBy: { guildId: "asc" },
      take: DAILY_PAGE + 1,
    });
    expect(page.guilds).toHaveLength(DAILY_PAGE);
    expect(page.guilds[0]).not.toHaveProperty("locale");
    expect(page.next).toBe(id(DAILY_PAGE - 1));
  });

  it("validates the hour and the cursor", async () => {
    expect((await call("?hour=7")).status).toBe(200);
    expect((await call("?hour=24")).status).toBe(400);
    expect((await call("?hour=x")).status).toBe(400);
    expect((await call("?hour=7&after=1%27%3B")).status).toBe(400);
  });
});
