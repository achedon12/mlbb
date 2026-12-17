import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The official server's support data on the site: the pure shapes
 * (`@/lib/bot/support`), and the bot's real client (`SupportApi`, from
 * `bot/src/site/support`) talking to the real signed routes through a fetch
 * that dispatches to them, over a database kept in memory. A field the bot
 * sends and the site refuses, or an answer the bot cannot read, fails here.
 */

const SECRET = "a".repeat(64);
const GUILD = "111111111111111111";
const LEFT_GUILD = "111111111111111112";
const OTHER_GUILD = "111111111111111113";
const CHANNEL = "333333333333333331";
const CATEGORY = "333333333333333332";
const LOG = "333333333333333333";
const MEMBER = "222222222222222221";
const STAFF = "222222222222222222";
const ROLE = "555555555555555551";

Object.assign(process.env, {
  DATABASE_URL: "postgresql://x:y@localhost:5432/z",
  BOT_API_SECRET: SECRET,
  BOT_SESSION_SECRET: "b".repeat(64),
  BOT_INTERNAL_URL: "http://bot:3100",
  DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "c".repeat(32),
});

type Row = Record<string, unknown> & { channelId: string; guildId: string; userId: string; category: string; status: string; createdAt: Date };
const store = vi.hoisted(() => ({ settings: new Map<string, Record<string, unknown>>(), tickets: [] as Row[] }));
vi.mock("@/lib/db", () => {
  const guilds: Record<string, { leftAt: Date | null }> = {
    "111111111111111111": { leftAt: null },
    "111111111111111112": { leftAt: new Date() },
    "111111111111111113": { leftAt: null },
  };
  const active = (r: Row) => r.status !== "deleted";
  const db = {
    guild: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const guild = guilds[where.id];
        return guild ? { ...guild, settings: store.settings.get(where.id) ?? null } : null;
      }),
    },
    guildSettings: {
      upsert: vi.fn(async ({ where, create, update }: { where: { guildId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const current = store.settings.get(where.guildId);
        const next = current ? { ...current, ...update } : { ...create };
        store.settings.set(where.guildId, next);
        return next;
      }),
    },
    supportTicket: {
      findMany: vi.fn(async ({ where }: { where: { guildId: string } }) => store.tickets.filter((t) => t.guildId === where.guildId && active(t) && !guilds[t.guildId]!.leftAt)),
      findUnique: vi.fn(async ({ where }: { where: { channelId: string } }) => store.tickets.find((t) => t.channelId === where.channelId) ?? null),
      findFirst: vi.fn(
        async ({ where }: { where: { guildId: string; userId: string; category: string } }) =>
          store.tickets.find((t) => t.guildId === where.guildId && t.userId === where.userId && t.category === where.category && active(t)) ?? null,
      ),
      count: vi.fn(async ({ where }: { where: { guildId: string } }) => store.tickets.filter((t) => t.guildId === where.guildId && active(t)).length),
      upsert: vi.fn(async ({ where, create, update }: { where: { channelId: string }; create: Row; update: Row }) => {
        const i = store.tickets.findIndex((t) => t.channelId === where.channelId);
        if (i < 0) store.tickets.push({ ...create });
        else store.tickets[i] = { ...store.tickets[i]!, ...update };
      }),
    },
  };
  return { databaseConfigured: () => true, db: () => db };
});

const { supportInput, supportView, supportWrite, ticketInput, ticketView } = await import("@/lib/bot/support");
type TicketRow = import("@/lib/bot/support").TicketRow;
const supportRoute = await import("@/app/api/bot/guilds/[id]/support/route");
const ticketsRoute = await import("@/app/api/bot/guilds/[id]/tickets/route");
const { SupportApi } = await import("../../bot/src/site/support");
type Ticket = import("../../bot/src/site/support").Ticket;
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
  const match = /^\/api\/bot\/guilds\/(\d+)\/(support|tickets)$/.exec(url.pathname);
  if (!match) return new Response("{}", { status: 404 });
  const params = { params: Promise.resolve({ id: match[1]! }) };
  const route = match[2] === "support" ? supportRoute : ticketsRoute;
  return init?.method === "POST" ? route.POST(request, params) : route.GET(request, params);
}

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
const api = () => new SupportApi(requester);

const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  channelId: CHANNEL,
  userId: MEMBER,
  category: "bot",
  subject: "The bot does not answer 🤖",
  status: "open",
  claimedBy: null,
  closedBy: null,
  createdAt: 1_800_000_000_000,
  closedAt: null,
  deleteAt: null,
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  store.settings.clear();
  store.tickets = [];
});

describe("pure shapes", () => {
  it("defaults when a server never saved anything", () => {
    expect(supportView(null)).toEqual({
      ticketCategoryId: null,
      ticketStaffRoleId: null,
      ticketLogChannelId: null,
      ticketDmTranscript: false,
      patchThreadChannelId: null,
      // Patch threads are opt-in.
      patchThreadsOff: true,
      patchThreadVersion: null,
    });
  });

  it("writes only the fields sent, and refuses the rest", () => {
    expect(supportWrite(supportInput.parse({ ticketLogChannelId: null, patchThreadsOff: true }))).toEqual({ ticketLogChannelId: null, patchThreadsOff: true });
    for (const body of [{ other: 1 }, { ticketCategoryId: "12" }, { patchThreadVersion: "x".repeat(41) }, { ticketDmTranscript: "yes" }]) {
      expect(supportInput.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it("checks a ticket: category, status, subject", () => {
    expect(ticketInput.safeParse(ticket()).success).toBe(true);
    expect(ticketInput.safeParse({ ...ticket(), category: "billing" }).success).toBe(false);
    expect(ticketInput.safeParse({ ...ticket(), status: "archived" }).success).toBe(false);
    expect(ticketInput.safeParse({ ...ticket(), subject: "" }).success).toBe(false);
    const row = { ...ticket(), createdAt: new Date(1_800_000_000_000), closedAt: null, deleteAt: null, category: "nope" } as unknown as TicketRow;
    expect(ticketView(row)).toBeNull();
  });
});

describe("the bot's client against the routes", () => {
  it("reads defaults, then saves the ticket settings and the patch thread", async () => {
    const client = api();
    expect(await client.settings(GUILD)).toMatchObject({ ticketCategoryId: null, patchThreadsOff: true });
    await client.update(GUILD, { ticketStaffRoleId: ROLE, ticketCategoryId: CATEGORY, ticketLogChannelId: LOG, ticketDmTranscript: true });
    const saved = await client.update(GUILD, { patchThreadVersion: "1.9.20" });
    expect(saved).toMatchObject({ ticketStaffRoleId: ROLE, ticketCategoryId: CATEGORY, ticketLogChannelId: LOG, ticketDmTranscript: true, patchThreadVersion: "1.9.20" });
    expect(await api().settings(GUILD, { fresh: true })).toEqual(saved);
  });

  it("refuses a server the bot left", async () => {
    await expect(api().update(LEFT_GUILD, { patchThreadsOff: true })).rejects.toThrow();
  });

  it("keeps tickets until deleted, one per member and category", async () => {
    const client = api();
    await client.saveTicket(GUILD, ticket());
    await client.saveTicket(GUILD, ticket({ status: "claimed", claimedBy: STAFF }));
    expect(await client.tickets(GUILD)).toEqual([ticket({ status: "claimed", claimedBy: STAFF })]);
    expect(await client.tickets(OTHER_GUILD)).toEqual([]);
    // A second one in the same category, another channel: refused.
    await expect(client.saveTicket(GUILD, ticket({ channelId: "333333333333333339" }))).rejects.toThrow();
    // Another server cannot take over a ticket by its channel id.
    await expect(client.saveTicket(OTHER_GUILD, ticket({ userId: STAFF }))).rejects.toThrow();
    await client.saveTicket(GUILD, ticket({ status: "closed", closedBy: MEMBER, closedAt: 1_800_000_100_000, deleteAt: 1_800_000_700_000 }));
    expect((await client.tickets(GUILD))[0]).toMatchObject({ status: "closed", deleteAt: 1_800_000_700_000 });
    await client.saveTicket(GUILD, ticket({ status: "deleted" }));
    expect(await client.tickets(GUILD)).toEqual([]);
    // Deleted: the member may open a new one in that category.
    await client.saveTicket(GUILD, ticket({ channelId: "333333333333333339" }));
    expect(await client.tickets(GUILD)).toHaveLength(1);
  });
});
