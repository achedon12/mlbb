import { globSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { matomoAnswer } from "../fixtures/admin/matomo.mjs";

const TOKEN = "token-of-the-tests";
const ENV = { NEXT_PUBLIC_MATOMO_URL: "https://matomo.test/stats", NEXT_PUBLIC_MATOMO_SITE_ID: "13", MATOMO_API_SITE_ID: "16", MATOMO_API_TOKEN: TOKEN };

const logged = vi.hoisted(() => ({ log: vi.fn(async (...args: unknown[]) => void args) }));
vi.mock("@/lib/log", () => logged);

const client = await import("@/lib/admin/matomo-client");
const reports = await import("@/lib/admin/matomo");
const { sitePeriod } = await import("@/lib/admin/period");

const period = sitePeriod("7d", new Date("2026-12-16T10:00:00Z"));
const answer = (body: unknown, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
let fetcher: ReturnType<typeof vi.fn<typeof fetch>>;
/** Matomo as the fixtures describe it, with some reports replaced. */
const matomo = (replace: Record<string, unknown> = {}) =>
  fetcher.mockImplementation(async (_, init) => {
    const body = String(init?.body);
    const queries = [...new URLSearchParams(body)].filter(([k]) => k.startsWith("urls[")).map(([, v]) => new URLSearchParams(v));
    return answer(matomoAnswer(body, { token: TOKEN, sites: ["13", "16"] }).map((r: unknown, i: number) => replace[queries[i].get("method")!] ?? r));
  });

beforeEach(() => {
  Object.assign(process.env, ENV);
  client.clearMatomoCache();
  logged.log.mockClear();
  fetcher = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetcher);
});

describe("requests to Matomo", () => {
  it("sends the token in a POST body to the instance, never in the address, and follows no redirect", async () => {
    matomo();
    await reports.trafficReport(period);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://matomo.test/stats/index.php");
    expect(init).toMatchObject({ method: "POST", redirect: "error", cache: "no-store" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(new URLSearchParams(String(init?.body)).get("token_auth")).toBe(TOKEN);
  });

  it("only ever asks for the two sites of the environment", async () => {
    matomo();
    for (const load of [reports.trafficReport, reports.sourcesReport, reports.pagesReport, reports.eventsReport, reports.apiReport]) await load(period);
    await reports.liveReport();
    const sites = new Set<string | null>();
    for (const [, init] of fetcher.mock.calls)
      for (const [name, value] of new URLSearchParams(String(init?.body))) if (name.startsWith("urls[")) sites.add(new URLSearchParams(value).get("idSite"));
    expect([...sites].sort()).toEqual(["13", "16"]);
  });

  it.each(["all", "13,14", "0", "", " ", "13&idSite=1", "-1"])("refuses %j as a site id", (id) => {
    expect(client.matomoConfig("site", { ...ENV, NEXT_PUBLIC_MATOMO_SITE_ID: id })).toBeNull();
  });

  it("calls the listed reports only, none of which writes", async () => {
    matomo();
    for (const load of [reports.trafficReport, reports.sourcesReport, reports.pagesReport, reports.eventsReport, reports.apiReport]) await load(period);
    await reports.liveReport();
    const asked = new Set<string>();
    for (const [url, init] of fetcher.mock.calls) {
      expect(url).toBe("https://matomo.test/stats/index.php");
      const form = new URLSearchParams(String(init?.body));
      expect(form.get("method")).toBe("API.getBulkRequest");
      for (const [name, value] of form) if (name.startsWith("urls[")) asked.add(new URLSearchParams(value).get("method")!);
    }
    expect([...asked].sort()).toEqual([...client.METHODS].sort());
    for (const method of client.METHODS) expect(method).toMatch(/^[A-Z][A-Za-z]+\.get([A-Z][A-Za-z]*)?$/);
  });

  it.each([
    [{ method: "SitesManager.deleteSite" }],
    [{ method: "UsersManager.getUsers" }],
    [{ method: "API.getBulkRequest" }],
    [{ method: "VisitsSummary.get&idSite=1" }],
    [{ method: "VisitsSummary.get", idSite: "1" }],
    [{ method: "VisitsSummary.get", token_auth: "x" }],
    [{ method: "VisitsSummary.get", module: "x" }],
  ])("sends nothing for %j", async (query) => {
    await expect(client.matomoBulk("site", [query as never], fetcher)).rejects.toThrow("not allowed");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("keeps the site whatever a parameter holds", async () => {
    matomo();
    await client.matomoBulk("site", [{ method: "VisitsSummary.get", period: "day", date: "2026-12-01,2026-12-02&idSite=1" }]).catch(() => undefined);
    const inner = new URLSearchParams(new URLSearchParams(String(fetcher.mock.calls[0][1]?.body)).get("urls[0]")!);
    expect(inner.getAll("idSite")).toEqual(["13"]);
  });

  it("is reached by no route: only the admin's server code imports it", () => {
    const importers = globSync("src/**/*.{ts,tsx}").filter((f) => /admin\/matomo(-client)?"|\.\/matomo(-client)?"/.test(readFileSync(f, "utf8")));
    expect(importers.length).toBeGreaterThan(0);
    expect(importers.filter((f) => !/^src\/(lib\/admin|components\/admin|app\/\[locale\]\/account\/admin)\//.test(f))).toEqual([]);
    for (const f of importers) expect(readFileSync(f, "utf8"), f).not.toMatch(/^"use (client|server)"/);
  });

  it("is not configured without a token or an address, and asks nothing", async () => {
    for (const name of ["MATOMO_API_TOKEN", "NEXT_PUBLIC_MATOMO_URL"]) expect(client.matomoConfig("site", { ...ENV, [name]: "" })).toBeNull();
    expect(client.matomoConfig("site", { ...ENV, NEXT_PUBLIC_MATOMO_URL: "ftp://x" })).toBeNull();
    process.env.MATOMO_API_TOKEN = "";
    expect(await reports.trafficReport(period)).toEqual({ ok: false, reason: "unconfigured" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("failures", () => {
  const refusal = { result: "error", message: `Unable to authenticate with the provided token ${TOKEN}.` };
  it.each([
    ["no answer", () => fetcher.mockRejectedValue(new Error(`failed with ${TOKEN}`)), "unavailable"],
    ["a server error", () => fetcher.mockImplementation(async () => answer("<h1>502</h1>", 502)), "unavailable"],
    ["a forbidden answer", () => fetcher.mockImplementation(async () => answer({}, 403)), "refused"],
    ["a wrong token", () => fetcher.mockImplementation(async () => answer(refusal)), "refused"],
    ["every report refused", () => fetcher.mockImplementation(async () => answer([refusal, refusal])), "refused"],
    ["a page instead of JSON", () => fetcher.mockImplementation(async () => answer("<html>")), "unreadable"],
    ["fewer reports than asked", () => fetcher.mockImplementation(async () => answer([{}])), "unreadable"],
    ["another shape", () => matomo({ "VisitsSummary.get": { value: 12 } }), "unreadable"],
  ] as const)("%s: %s", async (_, setup, reason) => {
    setup();
    expect(await reports.trafficReport(period)).toEqual({ ok: false, reason });
    // Neither the token nor Matomo's own words reach the log.
    expect(JSON.stringify(logged.log.mock.calls)).not.toContain(TOKEN);
  });

  it("loses only the report that failed", async () => {
    matomo({ "UserCountry.getCountry": { result: "error", message: "boom" }, "VisitFrequency.get": { result: "error", message: "boom" } });
    const sources = await reports.sourcesReport(period);
    expect(sources.ok && sources.data.countries).toBeNull();
    expect(sources.ok && sources.data.referrers?.[0].id).toBe("Google");
    const traffic = await reports.trafficReport(period);
    expect(traffic.ok && traffic.data.current.returning).toBeNull();
    expect(traffic.ok && Object.keys(traffic.data.days[0].values)).toEqual(["visits"]);
  });
});

describe("cache", () => {
  it("asks once for views at the same time and within the delay", async () => {
    const load = vi.fn(async () => 1);
    await Promise.all([client.cachedReport("k", 1000, load, 5), client.cachedReport("k", 1000, load, 5)]);
    expect(await client.cachedReport("k", 1000, load, 900)).toEqual({ ok: true, data: 1, at: 5, stale: false });
    expect(load).toHaveBeenCalledTimes(1);
    await client.cachedReport("k", 1000, load, 1500);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shows the last figures, as old ones, while Matomo is down, then says it is", async () => {
    const down = vi.fn(async () => { throw new client.MatomoError("unavailable"); });
    await client.cachedReport("k", 1000, async () => 1, 5);
    expect(await client.cachedReport("k", 1000, down, 2000)).toEqual({ ok: true, data: 1, at: 5, stale: true });
    // Not asked again at once.
    await client.cachedReport("k", 1000, down, 3000);
    expect(down).toHaveBeenCalledTimes(1);
    expect(await client.cachedReport("k", 1000, down, 7 * 3600_000)).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("figures", () => {
  beforeEach(() => void matomo());

  it("adds the days of the period and of the one before, and works the rates out of the counts", () => {
    const day = (nb_visits: number) => ({ nb_visits, nb_uniq_visitors: nb_visits / 2, nb_actions: nb_visits * 3, bounce_count: nb_visits / 4, sum_visit_length: nb_visits * 60 });
    const days = { "2026-12-01": day(40), "2026-12-02": day(100), "2026-12-03": null, "2026-12-04": day(300) };
    expect(reports.sumTraffic(days, { "2026-12-02": { nb_visits_returning: 7 } }, "2026-12-02", "2026-12-04", 3)).toEqual({
      visits: 400, dailyVisitors: 200 / 3, actions: 1200, actionsPerVisit: 3, bounceRate: 0.25, averageTime: 60, returning: 7,
    });
    expect(reports.sumTraffic({}, null, "2026-12-02", "2026-12-04", 3)).toMatchObject({ visits: 0, bounceRate: 0, returning: null });
  });

  it("covers the seven days ending yesterday", async () => {
    const report = await reports.trafficReport(period);
    if (!report.ok) throw new Error(report.reason);
    expect(report.data.days.map((d) => d.key)).toEqual(period.keys);
    expect(report.data.days[0].values.new + report.data.days[0].values.returning).toBeGreaterThan(0);
    expect(report.data.current.bounceRate).toBeCloseTo(0.38, 1);
  });

  it("names channels and devices, and folds phablets into phones", async () => {
    const report = await reports.sourcesReport(period);
    if (!report.ok) throw new Error(report.reason);
    expect(report.data.channels?.map((c) => c.id)).toEqual(["search", "direct", "social", "website"]);
    expect(report.data.devices?.map((d) => d.id)).toEqual(["phone", "desktop", "tablet"]);
    expect(report.data.countries?.map((c) => c.id)).toEqual(["id", "fr", "ph", "xx"]);
    expect(reports.compareRows([{ label: "a", nb_visits: 3 }], [{ label: "b", nb_visits: 1 }], (r) => r.label)).toEqual([{ id: "a", visits: 3, previous: 0 }]);
    expect(reports.compareRows([{ label: "a", nb_visits: 3 }], null, (r) => r.label)).toEqual([{ id: "a", visits: 3, previous: null }]);
  });

  it("reads pages, entry pages with their bounce, and searches", async () => {
    const report = await reports.pagesReport(period);
    if (!report.ok) throw new Error(report.reason);
    expect(report.data.top?.[0].path).toBe("/fr/heroes/layla");
    expect(report.data.entries?.[0].bounceRate).toBeCloseTo(0.5, 1);
    expect(report.data.emptySearches).toEqual([{ term: "magic chess", searches: 13 }]);
    expect(reports.pagePath({ label: "x", url: "https://elsewhere.test/secret" })).toBe("/x");
  });

  it("reads events and goals", async () => {
    const report = await reports.eventsReport(period);
    if (!report.ok) throw new Error(report.reason);
    expect(report.data.categories?.map((c) => c.id)).toEqual(["Daily game", "Quiz", "Favourites"]);
    expect(report.data.goals?.map((g) => g.name)).toEqual(["Joined the Discord server", "Finished a game"]);
    expect(report.data.goals?.[0].conversions).toBeGreaterThan(0);
  });

  it("counts the API's calls and errors", async () => {
    const report = await reports.apiReport(period);
    if (!report.ok) throw new Error(report.reason);
    expect(report.data.endpoints?.find((e) => e.id === "patches")?.errors).toBe(0);
    expect(report.data.endpoints?.find((e) => e.id === "heroes")?.errors).toBeGreaterThan(0);
    expect(report.data.statuses?.map((s) => s.id)).toEqual(["200", "404"]);
    expect(report.data.calls.current).toBeGreaterThan(0);
  });

  it("reads the last half hour", async () => {
    expect(await reports.liveReport()).toMatchObject({ ok: true, data: { visitors: 17, actions: 64, visitsToday: 640 } });
  });
});
