import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { botAlerts } from "@/lib/admin/alerts";
import { adminFormat } from "@/lib/admin/format";
import { chartPoints, countIn, isSiteWindow, sitePeriod } from "@/lib/admin/period";
import { failureQuery, likePattern, serverQuery } from "@/lib/bot/admin-lists";
import type { BotStats } from "@/lib/bot/client";
import type { AdminStats } from "@/lib/bot/stats";

const NOW = new Date("2026-12-16T10:30:00Z");

describe("site periods", () => {
  it("are whole days ending yesterday, against as many just before", () => {
    const p = sitePeriod("7d", NOW);
    expect([p.from, p.to, p.previousFrom, p.previousTo]).toEqual(["2026-12-09", "2026-12-15", "2026-12-02", "2026-12-08"]);
    expect(p.keys).toHaveLength(7);
    expect(p.until.toISOString()).toBe("2026-12-16T00:00:00.000Z");
    expect(sitePeriod("13w", NOW).keys).toHaveLength(91);
  });

  it("accepts only its own windows", () => {
    expect(isSiteWindow("28d")).toBe(true);
    for (const w of ["toString", "24h", undefined, ["7d"]]) expect(isSiteWindow(w)).toBe(false);
  });

  it("draws a column a day, or a week past a month, losing nothing", () => {
    const p = sitePeriod("13w", NOW);
    const points = chartPoints(p.keys.map((key) => ({ key, values: { visits: 2 } })), p);
    expect(points).toHaveLength(13);
    expect(points.every((x) => x.values.visits === 14)).toBe(true);
    const week = sitePeriod("7d", NOW);
    expect(chartPoints([{ key: week.to, values: { visits: 5 } }], week).map((x) => x.values.visits ?? 0)).toEqual([0, 0, 0, 0, 0, 0, 5]);
  });

  it("counts dates on the right side of each bound, today left out", () => {
    const dates = ["2026-12-16T00:00:00Z", "2026-12-15T23:59:59Z", "2026-12-09T00:00:00Z", "2026-12-08T23:59:59Z", "2026-12-01T23:59:59Z"];
    expect(countIn(dates, sitePeriod("7d", NOW))).toEqual({ current: 2, previous: 1 });
  });
});

describe("what the address may ask of the lists", () => {
  it("falls back on known values", () => {
    expect(serverQuery({ q: "  dawn ", sort: "members; DROP TABLE", state: "failing", page: "-3" })).toEqual({ q: "dawn", sort: "members", state: "failing", page: 1 });
    expect(serverQuery({ sort: ["name", "joined"], page: "2" })).toMatchObject({ sort: "name", state: "active", page: 2 });
    expect(serverQuery({ q: "x".repeat(500) }).q).toHaveLength(100);
    expect(failureQuery({ status: "sent", type: "nope", page: "1e9" })).toEqual({ status: "all", type: "all", page: 1 });
    expect(failureQuery({ status: "forbidden", type: "botUpdates" })).toMatchObject({ status: "forbidden", type: "botUpdates" });
  });

  it("searches % and _ as written", () => {
    expect(likePattern("50%_a\\b")).toBe("%50\\%\\_a\\\\b%");
  });
});

describe("what needs attention", () => {
  const health = { shards: [{ id: 0, status: "ready" }], guildCount: 1 } as unknown as BotStats;
  const stats = (extra: object = {}) =>
    ({ window: "7d", commands: { total: 100, errors: 1, errorRate: 0.01 }, announcements: { failed: 0 }, servers: { failing: 0 }, ...extra }) as unknown as AdminStats;
  const backups = { files: [{ name: "a", size: 1, createdAt: "2026-12-16T03:30:00Z" }], status: null };
  const ids = (input: Partial<Parameters<typeof botAlerts>[0]>) => botAlerts({ health, stats: stats(), backups, now: NOW, ...input }).map((a) => a.id);

  it("is nothing when all is well", () => expect(ids({})).toEqual([]));

  it("names each problem once", () => {
    expect(ids({ health: null })).toEqual(["botDown"]);
    expect(ids({ health: { ...health, shards: [{ id: 0, status: "idle" }] } as unknown as BotStats })).toEqual(["shards"]);
    expect(ids({ backups: { files: [], status: null } })).toEqual(["backupOld"]);
    expect(ids({ backups: { files: [], status: { ok: false, at: "", durationMs: 1, trigger: "schedule" } } })).toEqual(["backupFailed"]);
    expect(ids({ stats: stats({ commands: { total: 100, errors: 5, errorRate: 0.05 }, announcements: { failed: 2 }, servers: { failing: 3 } }) })).toEqual(["errorRate", "failedDeliveries", "failingSettings"]);
  });

  it("does not raise a rate over a handful of commands, nor what could not be read", () => {
    expect(ids({ stats: stats({ commands: { total: 4, errors: 1, errorRate: 0.25 } }) })).toEqual([]);
    expect(ids({ stats: null, backups: null })).toEqual([]);
  });
});

describe("formats", () => {
  const f = adminFormat("en");
  it("writes durations in their two largest units", () => {
    expect(f.duration(93_784)).toBe("1 day 2 hr");
    expect(f.duration(125)).toBe("2 min 5 sec");
    expect(f.duration(0)).toBe("0 sec");
  });
  it("names countries and languages, and leaves an unknown code as it is", () => {
    expect(f.country("fr")).toBe("France");
    expect(f.language("fr")).toBe("Français");
    expect(f.language("not a code")).toBe("not a code");
  });
});

describe("the Matomo token", () => {
  it("is documented, and is not handed to the bot", () => {
    expect(readFileSync(".env.example", "utf8")).toMatch(/^MATOMO_API_TOKEN=$/m);
    const compose = readFileSync("docker-compose.yml", "utf8");
    expect(compose).not.toMatch(/MATOMO_API_TOKEN:/);
  });
});
