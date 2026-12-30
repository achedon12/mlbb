import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Errors kept for the admin's Errors page: grouping, sample, throttle, storage, the admin route. */

const SESSION_SECRET = "b".repeat(64);
const ADMIN = "555555555555555555";
const PLAYER = "222222222222222222";
Object.assign(process.env, {
  DATABASE_URL: "postgresql://x:y@127.0.0.1:1/z",
  BOT_API_SECRET: "a".repeat(64),
  BOT_SESSION_SECRET: SESSION_SECRET,
  BOT_INTERNAL_URL: "http://127.0.0.1:1",
  DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "c".repeat(32),
  BOT_SUPER_ADMIN_IDS: ADMIN,
});

const jar = vi.hoisted(() => ({ session: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (jar.session ? { value: jar.session } : undefined) }),
  headers: async () => new Headers(),
}));

const store = vi.hoisted(() => ({
  errorGroup: {
    updateMany: vi.fn<(a: unknown) => Promise<{ count: number }>>(async () => ({ count: 1 })),
    create: vi.fn<(a: unknown) => Promise<unknown>>(async () => ({})),
    deleteMany: vi.fn<(a: unknown) => Promise<{ count: number }>>(async () => ({ count: 2 })),
    count: vi.fn<(a: unknown) => Promise<number>>(async () => 0),
  },
}));
vi.mock("@/lib/db", () => ({ databaseConfigured: () => true, db: () => ({ errorGroup: store.errorGroup }) }));

const hook = vi.hoisted(() => ({
  url: vi.fn(async (): Promise<string | null> => null),
  post: vi.fn(async () => undefined),
}));
vi.mock("@/lib/admin/weekly-report-server", () => ({ reportWebhookUrl: hook.url, postWebhook: hook.post }));

const { createThrottle, describeError, errorFilters, fingerprint, firstFrame, normalise, trimSample } = await import("@/lib/admin/errors");
const { alertBudget, alertEmbed, alertNewError, ALERTS_PER_HOUR, BROWSER_NEW_PER_HOUR, BROWSER_OPEN_MAX, errorRecorder, THROTTLE_KEYS, inertText, purgeErrorGroups, writeErrorGroup } = await import("@/lib/admin/errors-server");
const { log, logError, setErrorSink } = await import("@/lib/log");
const { readBotConfig } = await import("@/lib/bot/config");
const { sealSession } = await import("@/lib/bot/session");
const route = await import("@/app/api/discord/admin/errors/route");

const config = readBotConfig(process.env);
if (typeof config === "string") throw new Error("test configuration invalid");

const STACK_A = [
  "TypeError: Cannot read properties of undefined (reading 'name')",
  "    at heroCard (/app/.next/server/chunks/ssr/src_lib_heroes_1a2b3c4d.js:12:345)",
  "    at node:internal/process/task_queues:95:5",
].join("\n");
const STACK_B = [
  "TypeError: Cannot read properties of undefined (reading 'name')",
  "    at async Promise.all (index 0)",
  "    at heroCard (/app/.next/server/chunks/ssr/src_lib_heroes_9f8e7d6c.js:14:12)",
].join("\n");

describe("fingerprint", () => {
  it("masks ids, numbers, hashes and query strings", () => {
    expect(normalise("guild 123456789012345678 failed after 3 tries at https://x.example/a?token=abc#f")).toBe(
      "guild <id> failed after <n> tries at https://x.example/a",
    );
    expect(normalise("user 0b9c2f4e-1d3a-4c5b-8e7f-6a5b4c3d2e1f")).toBe("user <id>");
  });

  it("groups the same error whatever the ids, lines and bundle hashes", () => {
    const one = fingerprint("server", "sync failed: guild 111111111111111111 not found", STACK_A);
    const two = fingerprint("server", "sync failed: guild 999999999999999999 not found", STACK_B);
    expect(one).toBe(two);
    expect(one).toMatch(/^[0-9a-f]{64}$/);
  });

  it("tells apart other messages, places and sources", () => {
    const base = fingerprint("server", "sync failed", STACK_A);
    expect(fingerprint("server", "save failed", STACK_A)).not.toBe(base);
    expect(fingerprint("browser", "sync failed", STACK_A)).not.toBe(base);
    expect(fingerprint("server", "sync failed", STACK_A.replace("heroCard", "itemCard"))).not.toBe(base);
  });

  it("takes the first frame of the site's own code, browser stacks included", () => {
    expect(firstFrame(STACK_B)).toContain("heroCard");
    expect(firstFrame("Error: x\n    at node:internal/a:1:2\n    at f (/app/node_modules/pg/x.js:1:2)")).toBe("at node:internal/a:1:2");
    expect(firstFrame("render@https://mlbbdex.com/_next/static/chunks/page-1a2b3c4d5e.js:1:2345")).toContain("render@");
    expect(firstFrame(undefined)).toBeNull();
  });

  it("reads a browser report's own message and a server error's cause", () => {
    const browser = describeError("browser error", { source: "client", message: "Hydration failed", stack: STACK_A, path: "/fr" });
    expect(browser).toMatchObject({ source: "browser", message: "Hydration failed" });
    const server = describeError("weekly report not sent", { error: "Discord: 502", stack: STACK_A });
    expect(server).toMatchObject({ source: "server", message: "weekly report not sent: Discord: 502" });
    expect(describeError("weekly report not sent", { error: "Discord: 503" }).fingerprint).toBe(describeError("weekly report not sent", { error: "Discord: 502" }).fingerprint);
  });
});

describe("sample", () => {
  it("masks secrets and webhook addresses, cuts the stack", () => {
    const sample = trimSample({
      token: "abc",
      headers: { authorization: "Bearer x", accept: "json" },
      error: "POST https://discord.com/api/webhooks/123456789012345678/AbCdEf failed",
      stack: ["Error", ...Array.from({ length: 40 }, (_, i) => `    at f${i} (/app/x.js:1:1)`)].join("\n"),
    });
    expect(sample.token).toBe("[redacted]");
    expect(sample.headers).toEqual({ authorization: "[redacted]", accept: "json" });
    expect(sample.error).toBe("POST [redacted] failed");
    expect(String(sample.stack).split("\n")).toHaveLength(15);
    expect(trimSample({ url: "https://stats.example/index.php?module=API&token_auth=0123abcd&format=json" }).url).toBe(
      "https://stats.example/index.php?module=API&token_auth=[redacted]&format=json",
    );
  });

  it("stays within 4 KB", () => {
    const big = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k${i}`, "x".repeat(5_000)]));
    expect(Buffer.byteLength(JSON.stringify(trimSample(big)))).toBeLessThanOrEqual(4096);
    expect(Buffer.byteLength(JSON.stringify(trimSample({ stack: "y".repeat(50_000) })))).toBeLessThanOrEqual(4096);
  });
});

describe("throttle", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("writes once per window, the skipped occurrences counted into the next write", async () => {
    const write = vi.fn<(entry: string, count: number) => Promise<undefined>>(async () => undefined);
    const record = createThrottle(write, { windowMs: 30_000 });
    record("a", "first");
    record("a", "second");
    record("a", "third");
    record("b", "other");
    expect(write.mock.calls).toEqual([
      ["first", 1],
      ["other", 1],
    ]);
    await vi.advanceTimersByTimeAsync(29_999);
    expect(write).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(write.mock.calls[2]).toEqual(["third", 2]);
    // Nothing waiting: no empty write at the end of the next window.
    await vi.advanceTimersByTimeAsync(60_000);
    expect(write).toHaveBeenCalledTimes(3);
    record("a", "later");
    expect(write.mock.calls[3]).toEqual(["later", 1]);
  });

  it("hands a failed write to `failed`, never to the caller", async () => {
    const failed = vi.fn();
    const record = createThrottle(
      vi.fn(async () => {
        throw new Error("database down");
      }),
      { failed },
    );
    const thrower = createThrottle(
      () => {
        throw new Error("sync");
      },
      { failed },
    );
    expect(() => record("a", 1)).not.toThrow();
    expect(() => thrower("a", 1)).not.toThrow();
    await vi.advanceTimersByTimeAsync(0);
    expect(failed).toHaveBeenCalledTimes(2);
  });
});

describe("recording from the log", () => {
  afterEach(() => {
    setErrorSink(null);
    vi.restoreAllMocks();
  });

  it("records each error once, and a failed database write never logs an error again", async () => {
    const lines = vi.spyOn(console, "error").mockImplementation(() => undefined);
    store.errorGroup.updateMany.mockRejectedValueOnce(new Error("connection refused"));
    const sink = vi.fn(errorRecorder());
    setErrorSink(sink);
    await logError("sync failed", new Error("boom 42"));
    await new Promise((done) => setTimeout(done, 10));
    expect(sink).toHaveBeenCalledTimes(1);
    expect(store.errorGroup.updateMany).toHaveBeenCalledTimes(1);
    // The log line, then one line about the write: no second error recorded.
    expect(lines).toHaveBeenCalledTimes(2);
    expect(String(lines.mock.calls[1][0])).toContain("errors: group not recorded");
  });

  it("ignores the other levels and a sink that throws", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const sink = vi.fn(() => {
      throw new Error("sink broken");
    });
    setErrorSink(sink);
    await log("info", "fine");
    await log("warning", "hmm");
    expect(sink).not.toHaveBeenCalled();
    await expect(log("error", "bad")).resolves.toBeUndefined();
    expect(sink).toHaveBeenCalledTimes(1);
  });
});

describe("storage", () => {
  beforeEach(() => {
    store.errorGroup.updateMany.mockReset().mockResolvedValue({ count: 1 });
    store.errorGroup.create.mockReset().mockResolvedValue({});
  });
  const entry = describeError("sync failed", { error: "boom" });

  it("adds the occurrences to a known group and reopens it", async () => {
    const now = new Date("2026-12-30T10:00:00Z");
    expect(await writeErrorGroup(entry, 3, now)).toBe("updated");
    expect(store.errorGroup.updateMany).toHaveBeenCalledWith({
      where: { fingerprint: entry.fingerprint },
      data: expect.objectContaining({ count: { increment: 3 }, lastSeen: now, resolvedAt: null }),
    });
    expect(store.errorGroup.create).not.toHaveBeenCalled();
  });

  it("creates a new group, or joins the one the other slot just created", async () => {
    store.errorGroup.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await writeErrorGroup(entry, 1)).toBe("created");
    expect(store.errorGroup.create).toHaveBeenCalledWith({ data: expect.objectContaining({ fingerprint: entry.fingerprint, count: 1 }) });

    store.errorGroup.updateMany.mockResolvedValueOnce({ count: 0 });
    store.errorGroup.create.mockRejectedValueOnce(Object.assign(new Error("unique"), { code: "P2002" }));
    expect(await writeErrorGroup(entry, 1)).toBe("updated");
    expect(store.errorGroup.updateMany).toHaveBeenCalledTimes(3);
  });

  it("purges the groups not seen for 30 days", async () => {
    expect(await purgeErrorGroups(new Date("2026-12-31T00:00:00Z"))).toBe(2);
    expect(store.errorGroup.deleteMany).toHaveBeenCalledWith({ where: { lastSeen: { lt: new Date("2026-12-01T00:00:00Z") } } });
  });
});

describe("new error alerts", () => {
  const server = describeError("sync failed", { error: "boom" });
  const browser = describeError("browser error", { source: "client", message: "@everyone free skins https://evil.example" });
  const HOUR = 3600_000;
  beforeEach(() => {
    hook.post.mockClear();
    hook.url.mockResolvedValue("https://discord.com/api/webhooks/1/x");
  });
  const texts = () => (hook.post.mock.calls as unknown as [string, { title: string; description?: string }[]][]).map(([, [embed]]) => `${embed.title} ${embed.description}`);

  it("posts only when the report's webhook is set", async () => {
    hook.url.mockResolvedValueOnce(null);
    await alertNewError(server, hook.post, 1 * HOUR);
    expect(hook.post).not.toHaveBeenCalled();
  });

  it("keeps a budget per source, then says once that the next ones are suppressed", async () => {
    const at = 10 * HOUR;
    for (let i = 0; i < 10; i++) await alertNewError(browser, hook.post, at);
    expect(hook.post).toHaveBeenCalledTimes(ALERTS_PER_HOUR.browser + 1);
    expect(texts().at(-1)).toContain("suspendues");
    // The browser's flood leaves the server's budget whole.
    for (let i = 0; i < 15; i++) await alertNewError(server, hook.post, at);
    expect(hook.post).toHaveBeenCalledTimes(ALERTS_PER_HOUR.browser + 1 + ALERTS_PER_HOUR.server + 1);
    expect(alertBudget("server", at + HOUR)).toBe("send");
  });

  it("never quotes a browser's words, and makes a server message inert", async () => {
    expect(alertEmbed(browser, "send")).toEqual({ title: "Nouvelle erreur navigateur", description: expect.stringMatching(/\/fr\/account\/admin\/errors$/), color: expect.any(Number) });
    expect(JSON.stringify(alertEmbed(browser, "send"))).not.toContain("everyone");
    const text = inertText("@everyone [click](https://evil.example/x) `code`\n**bold** <@&123> line two");
    expect(text).toMatch(/^`[^`]+`$/);
    expect(text).not.toMatch(/https:\/\/|\]\(|\n|\*\*|<@/);
    expect(text).toContain("@\u200beveryone");
    expect(text).toContain("evil.example");
  });

  it("sends the webhook with mentions off", async () => {
    const actual = await vi.importActual<typeof import("@/lib/admin/weekly-report-server")>("@/lib/admin/weekly-report-server");
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await actual.postWebhook("https://discord.com/api/webhooks/1/x", [alertEmbed(server, "send")], fetcher as unknown as typeof fetch);
    const sent = JSON.parse(String((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.allowed_mentions).toEqual({ parse: [] });
  });
});

describe("hostile browser input", () => {
  const fast = (run: () => unknown) => {
    const start = performance.now();
    run();
    return performance.now() - start;
  };

  it("runs in linear time on pathological stacks and messages", () => {
    const huge = 200_000;
    const inputs = [
      "at " + " ".repeat(huge) + "x",
      "a@" + ":1".repeat(huge / 2),
      "@".repeat(huge) + ":1",
      "?" + "a".repeat(huge),
      "?token" + "x".repeat(huge) + "=",
      "&".repeat(huge) + "=1",
      "1a".repeat(huge / 2),
      ("x".repeat(400) + "\n").repeat(5_000),
    ];
    for (const text of inputs) {
      expect(fast(() => describeError("browser error", { source: "client", message: text, stack: text, path: text }))).toBeLessThan(250);
      expect(fast(() => inertText(text))).toBeLessThan(50);
    }
  });

  it("folds new keys once the throttle is full, instead of growing", () => {
    const write = vi.fn<(e: string, n: number) => Promise<undefined>>(async () => undefined);
    const record = createThrottle(write, { keysMax: 2, overflowOf: (e: string) => ["overflow", `folded ${e}`] });
    record("a", "a");
    record("b", "b");
    record("c", "c");
    record("d", "d");
    expect(write.mock.calls.map(([e]) => e)).toEqual(["a", "b", "folded c"]);
    const dropper = vi.fn<(e: string, n: number) => Promise<undefined>>(async () => undefined);
    const strict = createThrottle(dropper, { keysMax: 1 });
    strict("a", "a");
    strict("b", "b");
    expect(dropper).toHaveBeenCalledTimes(1);
  });
});

/** A distinct letters-only word per number: digits would be masked by the fingerprint. */
const letters = (n: number): string => (n < 26 ? "" : letters(Math.floor(n / 26) - 1)) + String.fromCharCode(97 + (n % 26));

describe("throttle per source", () => {
  it("lets a flood of browser reports fold browser errors only", () => {
    const write = vi.fn<(e: { fingerprint: string }, n: number) => Promise<undefined>>(async () => undefined);
    const record = errorRecorder(write);
    for (let i = 0; i < THROTTLE_KEYS.browser + 50; i++) record("browser error", { source: "client", message: `kind ${letters(i)}` });
    const browser = write.mock.calls.map(([e]) => e.fingerprint);
    expect(browser).toHaveLength(THROTTLE_KEYS.browser + 1);
    expect(browser.at(-1)).toBe("browser:overflow");
    record("sync failed", { error: "a server problem" });
    const last = write.mock.calls.at(-1)![0];
    expect(last.fingerprint).not.toMatch(/overflow/);
    expect(last).toMatchObject({ source: "server" });
  });
});

describe("browser group cap", () => {
  beforeEach(() => {
    store.errorGroup.updateMany.mockReset().mockResolvedValue({ count: 0 });
    store.errorGroup.create.mockReset().mockResolvedValue({});
    store.errorGroup.count.mockReset().mockResolvedValue(0);
  });
  const report = (i: number) => describeError("browser error", { source: "client", message: `failure kind ${"abcdefghij"[i % 10]}${"klmnopqrst"[Math.floor(i / 10) % 10]}` });
  const created = () => store.errorGroup.create.mock.calls.map(([a]) => (a as { data: { fingerprint: string } }).data.fingerprint);

  it("folds new browser groups into one past 500 open", async () => {
    store.errorGroup.count.mockResolvedValue(BROWSER_OPEN_MAX);
    expect(await writeErrorGroup(report(1), 1, new Date("2027-01-01T00:00:00Z"))).toBe("folded");
    expect(created()).toEqual(["browser:overflow"]);
    // The overflow group exists: counted, not created again.
    store.errorGroup.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    expect(await writeErrorGroup(report(2), 3, new Date("2027-01-01T00:00:01Z"))).toBe("folded");
    expect(store.errorGroup.updateMany).toHaveBeenLastCalledWith({ where: { fingerprint: "browser:overflow" }, data: expect.objectContaining({ count: { increment: 3 } }) });
    expect(created()).toHaveLength(1);
  });

  it("reserves the hourly slot before the open count, so concurrent writes cannot overshoot", async () => {
    const at = new Date("2027-01-10T00:00:00Z");
    store.errorGroup.count.mockImplementation(() => new Promise<number>((done) => setTimeout(() => done(0), 5)));
    await Promise.all(Array.from({ length: BROWSER_NEW_PER_HOUR + 10 }, (_, i) => writeErrorGroup(report(i), 1, at)));
    expect(store.errorGroup.count).toHaveBeenCalledTimes(BROWSER_NEW_PER_HOUR);
    expect(created().filter((f) => f !== "browser:overflow")).toHaveLength(BROWSER_NEW_PER_HOUR);
  });

  it("gives the slot back when the open count refuses or fails", async () => {
    const at = new Date("2027-01-20T00:00:00Z");
    store.errorGroup.count.mockResolvedValueOnce(BROWSER_OPEN_MAX);
    expect(await writeErrorGroup(report(0), 1, at)).toBe("folded");
    store.errorGroup.count.mockRejectedValueOnce(new Error("down"));
    await expect(writeErrorGroup(report(1), 1, at)).rejects.toThrow("down");
    store.errorGroup.create.mockClear();
    for (let i = 2; i < BROWSER_NEW_PER_HOUR + 2; i++) await writeErrorGroup(report(i), 1, at);
    expect(created().filter((f) => f !== "browser:overflow")).toHaveLength(BROWSER_NEW_PER_HOUR);
  });

  it("creates at most 20 new browser groups an hour, server ones still free", async () => {
    const at = new Date("2027-02-01T00:00:00Z");
    for (let i = 0; i < BROWSER_NEW_PER_HOUR + 3; i++) await writeErrorGroup(report(i), 1, at);
    expect(created().filter((f) => f !== "browser:overflow")).toHaveLength(BROWSER_NEW_PER_HOUR);
    expect(created().filter((f) => f === "browser:overflow")).toHaveLength(3);
    expect(await writeErrorGroup(describeError("sync failed", { error: "new" }), 1, at)).toBe("created");
  });
});

describe("filters", () => {
  it("defaults to every source and the open errors", () => {
    expect(errorFilters({})).toEqual({ source: "all", status: "open" });
    expect(errorFilters({ source: "browser", status: "resolved" })).toEqual({ source: "browser", status: "resolved" });
    expect(errorFilters({ source: "evil", status: ["all"] })).toEqual({ source: "all", status: "all" });
  });
});

describe("admin route", () => {
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    route.POST(
      new Request("http://mlbb:3001/api/discord/admin/errors", {
        method: "POST",
        headers: { origin: "https://mlbbdex.com", "content-type": "application/json", "x-forwarded-for": "198.51.100.7", ...headers },
        body: JSON.stringify(body),
      }),
    );

  beforeEach(() => {
    store.errorGroup.updateMany.mockReset().mockResolvedValue({ count: 1 });
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it("is a missing page for anyone but a super admin, signed out refused", async () => {
    jar.session = sealSession(config, { id: PLAYER, name: "Leo", avatar: null });
    expect((await post({ action: "resolve", id: 1 })).status).toBe(404);
    jar.session = undefined;
    expect((await post({ action: "resolve", id: 1 })).status).toBe(401);
    expect(store.errorGroup.updateMany).not.toHaveBeenCalled();
  });

  it("resolves and reopens for a super admin, from the site's own pages only", async () => {
    jar.session = sealSession(config, { id: ADMIN, name: "Admin", avatar: null });
    expect((await post({ action: "resolve", id: 7 })).status).toBe(200);
    expect(store.errorGroup.updateMany).toHaveBeenLastCalledWith({ where: { id: 7 }, data: { resolvedAt: expect.any(Date) } });
    expect((await post({ action: "reopen", id: 7 })).status).toBe(200);
    expect(store.errorGroup.updateMany).toHaveBeenLastCalledWith({ where: { id: 7 }, data: { resolvedAt: null } });
    expect((await post({ action: "resolve", id: 7 }, { origin: "https://evil.example" })).status).toBe(403);
    expect(store.errorGroup.updateMany).toHaveBeenCalledTimes(2);
  });

  it("refuses a malformed request and answers 404 for a group that is gone", async () => {
    jar.session = sealSession(config, { id: ADMIN, name: "Admin", avatar: null });
    expect((await post({ action: "delete", id: 7 })).status).toBe(400);
    expect((await post({ action: "resolve", id: "7" })).status).toBe(400);
    store.errorGroup.updateMany.mockResolvedValueOnce({ count: 0 });
    expect((await post({ action: "resolve", id: 8 })).status).toBe(404);
  });
});
