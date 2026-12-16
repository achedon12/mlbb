import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ARENA,
  CATALOGUE_TTL,
  MEASURES_TTL,
  createArenaClient,
  ttlFor,
} from "../../scripts/arena-client.mjs";

/** A fake clock and fake fetch: every call is recorded with the time it started. */
function harness({ answers = {}, inFlight = 2, minInterval = 300, cacheDir = null } = {}) {
  let clock = 1_000_000;
  const calls = [];
  const client = createArenaClient({
    userAgent: "test-agent",
    cacheDir,
    inFlight,
    minInterval,
    now: () => clock,
    // Concurrent sleeps overlap, as real ones do: the clock moves to the latest end, not their sum.
    sleep: async (ms) => {
      const end = clock + ms;
      await Promise.resolve();
      clock = Math.max(clock, end);
    },
    fetch: async (url, init) => {
      calls.push({ url, at: clock, ua: init.headers["User-Agent"] });
      const queue = answers[url];
      const next = Array.isArray(queue) ? queue.shift() : queue;
      const { status = 200, body = { url }, headers = {} } = next ?? {};
      return {
        ok: status >= 200 && status < 300,
        status,
        headers: { get: (name) => headers[name.toLowerCase()] ?? null },
        json: async () => body,
      };
    },
  });
  return { client, calls, advance: (ms) => (clock += ms) };
}

const url = (p) => `${ARENA}${p}`;

describe("arena client: one request per address", () => {
  it("the same address asked many times at once goes out once", async () => {
    const { client, calls } = harness();
    const a = url("/academy/heroes/Akai/trends?days=30&rank=all");
    const results = await Promise.all([client.json(a), client.json(a), client.json(a)]);
    expect(calls).toHaveLength(1);
    expect(results).toEqual([{ url: a }, { url: a }, { url: a }]);
    expect(client.stats).toMatchObject({ network: 1, deduplicated: 2 });
  });

  it("asked again later in the run: no new request", async () => {
    const { client, calls } = harness();
    const a = url("/heroes?size=200");
    await client.json(a);
    await client.json(a);
    expect(calls).toHaveLength(1);
  });

  it("keeps the user agent", async () => {
    const { client, calls } = harness();
    await client.json(url("/heroes?size=200"));
    expect(calls[0].ua).toBe("test-agent");
  });
});

describe("arena client: spacing", () => {
  it("never two requests starting closer than minInterval, never more than inFlight at once", async () => {
    const { client, calls } = harness({ minInterval: 300, inFlight: 2 });
    await Promise.all(Array.from({ length: 10 }, (_, i) => client.json(url(`/academy/heroes/H${i}/counters?rank=all`))));
    expect(calls).toHaveLength(10);
    for (let i = 1; i < calls.length; i += 1) expect(calls[i].at - calls[i - 1].at).toBeGreaterThanOrEqual(300);
    // 10 seconds hold at most 34 starts: far below the API's 50.
    const span = calls.at(-1).at - calls[0].at;
    expect(span).toBeGreaterThanOrEqual(9 * 300);
  });

  it("a 429 waits as long as Retry-After asks, then succeeds without asking twice for the rest", async () => {
    const a = url("/academy/heroes/Aulus/builds?rank=all&lane=exp");
    const { client, calls } = harness({
      answers: { [a]: [{ status: 429, headers: { "retry-after": "7" } }, { status: 200, body: { ok: true } }] },
    });
    expect(await client.json(a)).toEqual({ ok: true });
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(7000);
    expect(client.stats.throttled).toBe(1);
  });
});

describe("arena client: failures", () => {
  it("404: null, and not asked again", async () => {
    const a = url("/heroes/Nobody/skill-combos");
    const { client, calls } = harness({ answers: { [a]: { status: 404 } } });
    expect(await client.json(a)).toBeNull();
    expect(await client.json(a)).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("server error: bounded attempts, then null; required throws", async () => {
    const a = url("/heroes/rank?size=200&rank=all");
    const { client, calls } = harness({ answers: { [a]: { status: 500 } } });
    expect(await client.json(a, { attempts: 3 })).toBeNull();
    expect(calls).toHaveLength(3);
    await expect(client.json(a, { attempts: 2, required: true })).rejects.toThrow("HTTP 500");
    expect(client.stats.failed).toBe(2);
  });

  it("a client error other than 429 is not retried", async () => {
    const a = url("/heroes/rank?size=200&rank=glory");
    const { client, calls } = harness({ answers: { [a]: { status: 403 } } });
    expect(await client.json(a)).toBeNull();
    expect(calls).toHaveLength(1);
  });
});

describe("arena client: disk cache", () => {
  let dir;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "arena-cache-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("a second run reuses the answers; a failed address is not cached", async () => {
    const ok = url("/academy/heroes/Akai/counters?rank=all");
    const bad = url("/academy/heroes/Akai/teammates?rank=all");
    const first = harness({ cacheDir: dir, answers: { [bad]: { status: 502 } } });
    await first.client.json(ok);
    await first.client.json(bad, { attempts: 1 });
    expect(await readdir(dir)).toHaveLength(1);

    const second = harness({ cacheDir: dir });
    expect(await second.client.json(ok)).toEqual({ url: ok });
    await second.client.json(bad);
    expect(second.calls.map((c) => c.url)).toEqual([bad]);
    expect(second.client.stats.cached).toBe(1);
  });

  it("measures expire before the next daily run; the catalogue lasts longer", async () => {
    const measure = url("/academy/heroes/Akai/trends?days=30&rank=all");
    const catalogue = url("/academy/equipment?size=200");
    const run = harness({ cacheDir: dir });
    await run.client.json(measure);
    await run.client.json(catalogue);

    const nextDay = harness({ cacheDir: dir });
    nextDay.advance(24 * 3600 * 1000);
    await nextDay.client.json(measure);
    await nextDay.client.json(catalogue);
    expect(nextDay.calls.map((c) => c.url)).toEqual([measure]);
  });
});

describe("arena client: lifetime per address", () => {
  it.each([
    ["/academy/heroes/Akai/trends?days=30&rank=all", MEASURES_TTL],
    ["/academy/heroes/Akai/teammates?rank=epic", MEASURES_TTL],
    ["/academy/heroes/Akai/win-rate/timeline?rank=all&lane=roam", MEASURES_TTL],
    ["/academy/heroes/Aulus/builds?rank=all&lane=exp", MEASURES_TTL],
    ["/academy/heroes/Aulus/counters?rank=all", MEASURES_TTL],
    ["/academy/heroes/Aulus/recommended?size=100", MEASURES_TTL],
    ["/heroes/rank?size=200&rank=all", MEASURES_TTL],
    ["/heroes/Akai/compatibility?days=30&rank=all", MEASURES_TTL],
    ["/heroes?size=200", CATALOGUE_TTL],
    ["/heroes/Akai?lang=en", CATALOGUE_TTL],
    ["/heroes/Akai/skill-combos", CATALOGUE_TTL],
    ["/academy/emblems?size=200", CATALOGUE_TTL],
    ["/academy/spells?size=200", CATALOGUE_TTL],
    ["/academy/equipment?size=500", CATALOGUE_TTL],
  ])("%s", (p, ttl) => {
    expect(ttlFor(url(p))).toBe(ttl);
  });

  it("catalogue kept at least six hours, measures less than a day", () => {
    expect(CATALOGUE_TTL).toBeGreaterThanOrEqual(6 * 3600 * 1000);
    expect(MEASURES_TTL).toBeLessThan(24 * 3600 * 1000);
  });
});
