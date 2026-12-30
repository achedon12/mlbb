import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRateGate } from "@/lib/rate-gate";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(() => vi.useRealTimers());

/** 3 at once, then one a second. */
const gate = (maxWaitMs = 60_000) => createRateGate({ burst: 3, perSecond: 1, maxWaitMs });

describe("createRateGate", () => {
  it("lets a burst through at once", async () => {
    const g = gate();
    expect(await Promise.all([g.acquire(), g.acquire(), g.acquire()])).toEqual([true, true, true]);
    expect(g.waiting()).toBe(0);
  });

  it("makes a call past the burst wait for the next token", async () => {
    const g = gate();
    await Promise.all([g.acquire(), g.acquire(), g.acquire()]);
    let started = false;
    const fourth = g.acquire().then((ok) => (started = ok));
    await vi.advanceTimersByTimeAsync(999);
    expect(started).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await fourth;
    expect(started).toBe(true);
  });

  it("starts urgent calls before background ones queued earlier", async () => {
    const g = gate();
    await Promise.all([g.acquire(), g.acquire(), g.acquire()]);
    const order: string[] = [];
    const low = g.acquire("low").then(() => order.push("low"));
    const high = g.acquire("high").then(() => order.push("high"));
    await vi.advanceTimersByTimeAsync(5_000);
    await Promise.all([low, high]);
    expect(order).toEqual(["high", "low"]);
  });

  it("refuses at once a call that would wait longer than allowed", async () => {
    const g = gate(1_500);
    await Promise.all([g.acquire(), g.acquire(), g.acquire()]);
    const fourth = g.acquire(); // 1 s away: queued
    expect(await g.acquire()).toBe(false); // 2 s away: refused
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await fourth).toBe(true);
  });

  it("refuses a waiter whose deadline passed while urgent calls went first", async () => {
    const g = gate(2_500);
    await Promise.all([g.acquire(), g.acquire(), g.acquire()]);
    const low = g.acquire("low");
    const high1 = g.acquire("high");
    const high2 = g.acquire("high");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await high1).toBe(true);
    expect(await high2).toBe(true);
    // Its turn would have come at 3 s, past its 2.5 s deadline.
    expect(await low).toBe(false);
  });

  it("never starts more than burst + rate × window in any window", async () => {
    const g = createRateGate({ burst: 15, perSecond: 3, maxWaitMs: 60_000 });
    const startedAt: number[] = [];
    const calls = Array.from({ length: 120 }, () => g.acquire().then((ok) => ok && startedAt.push(Date.now())));
    await vi.advanceTimersByTimeAsync(60_000);
    await Promise.all(calls);
    expect(startedAt).toHaveLength(120);
    for (const t of startedAt) {
      expect(startedAt.filter((u) => u >= t && u < t + 10_000).length).toBeLessThanOrEqual(45);
    }
  });
});
