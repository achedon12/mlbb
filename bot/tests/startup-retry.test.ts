import { describe, expect, it, vi } from "vitest";
import { createLfg, LfgManager, type LfgStore } from "../src/managers/lfg.js";
import { retryDelay, retryStartup, RETRY_GIVE_UP_MS } from "../src/managers/startup-retry.js";
import { TicketManager } from "../src/managers/tickets.js";
import { SiteUnavailableError } from "../src/site/http.js";

/**
 * The startup reads (open /lfg posts, tickets, temporary voice channels):
 * during a deploy the site restarts with the bot, so a first try meeting
 * SiteUnavailableError is tried again until the site answers.
 */

/** A fake clock: `sleep` moves it forward at once, and records the waits. */
function clock() {
  let now = 0;
  const waits: number[] = [];
  return {
    waits,
    now: () => now,
    sleep: async (ms: number) => {
      waits.push(ms);
      now += ms;
    },
  };
}

describe("retryStartup", () => {
  it("waits longer after each failure, then every 30 s", () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => retryDelay(n))).toEqual([5_000, 10_000, 20_000, 30_000, 30_000, 30_000]);
  });

  it("runs once when the site answers", async () => {
    const c = clock();
    const task = vi.fn(async () => "ok");
    expect(await retryStartup("test", task, c)).toBe(true);
    expect(task).toHaveBeenCalledTimes(1);
    expect(c.waits).toEqual([]);
  });

  it("tries again with backoff until the site is back", async () => {
    const c = clock();
    let calls = 0;
    const task = vi.fn(async () => {
      calls += 1;
      if (calls < 6) throw new SiteUnavailableError("HTTP 502", 502);
    });
    expect(await retryStartup("test", task, c)).toBe(true);
    expect(task).toHaveBeenCalledTimes(6);
    expect(c.waits).toEqual([5_000, 10_000, 20_000, 30_000, 30_000]);
  });

  it("gives up after about ten minutes, without throwing", async () => {
    const c = clock();
    const task = vi.fn(async () => {
      throw new SiteUnavailableError("request failed: ECONNREFUSED");
    });
    expect(await retryStartup("test", task, c)).toBe(false);
    const waited = c.waits.reduce((a, b) => a + b, 0);
    expect(waited).toBeLessThanOrEqual(RETRY_GIVE_UP_MS);
    expect(waited).toBeGreaterThan(RETRY_GIVE_UP_MS - 30_000);
    expect(task.mock.calls.length).toBeGreaterThan(15);
  });
});

describe("startup restores, with the site restarting", () => {
  it("restores the /lfg posts once the site answers", async () => {
    const c = clock();
    const NOW = Date.UTC(2026, 11, 17, 17, 13);
    const post = createLfg(
      { messageId: "300000000000000001", guildId: "100000000000000001", channelId: "200000000000000001", author: { id: "400000000000000001", badge: null }, mode: "ranked", rank: "epic", lane: "jungle", slots: 2, note: null },
      NOW - 60_000,
    );
    let reads = 0;
    const store: LfgStore = {
      list: async () => {
        reads += 1;
        if (reads < 3) throw new SiteUnavailableError("HTTP 503", 503);
        return [post];
      },
      save: async () => undefined,
      close: async () => undefined,
    };
    const manager = new LfgManager({ store, edit: async () => "ok", now: () => NOW });
    let result: unknown = null;
    expect(await retryStartup("lfg posts restore", async () => (result = await manager.restore(post.guildId)), c)).toBe(true);
    expect(reads).toBe(3);
    expect(result).toEqual({ restored: 1, closed: 0 });
    manager.stop();
  });

  it("restores the tickets once the site answers", async () => {
    const c = clock();
    let reads = 0;
    const ticket = { channelId: "500000000000000001", status: "open", deleteAt: null };
    const manager = new TicketManager({
      guildId: "100000000000000001",
      store: {
        list: async () => {
          reads += 1;
          if (reads < 2) throw new SiteUnavailableError("request failed: ECONNREFUSED");
          return [ticket] as never;
        },
        save: async () => undefined,
      },
      exists: () => true,
      deleteChannel: async () => "ok",
    });
    expect(await retryStartup("tickets restore", () => manager.restore(), c)).toBe(true);
    expect(reads).toBe(2);
    expect(c.waits).toEqual([5_000]);
    manager.stop();
  });
});
