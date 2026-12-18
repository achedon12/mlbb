import { describe, expect, it } from "vitest";
import { buildReportEmbeds, change, dueWeek, pageChanges, parseWebhookUrl, webhookTail, type WeekFigures } from "@/lib/admin/weekly-report";

/** The weekly report to Discord: the webhook address accepted, the week due, the embeds. */

const ID = "123456789012345678";
const TOKEN = "AbCdEf_GhIjKl-MnOpQrStUvWxYz0123456789abcdefghijklmnopqrstuvwxyz12";

describe("webhook address", () => {
  it("accepts Discord's webhooks only, normalised", () => {
    expect(parseWebhookUrl(`https://discord.com/api/webhooks/${ID}/${TOKEN}`)).toBe(`https://discord.com/api/webhooks/${ID}/${TOKEN}`);
    expect(parseWebhookUrl(`  https://discordapp.com/api/webhooks/${ID}/${TOKEN} `)).toBe(`https://discordapp.com/api/webhooks/${ID}/${TOKEN}`);
    expect(parseWebhookUrl(`https://canary.discord.com/api/v10/webhooks/${ID}/${TOKEN}`)).toBe(`https://canary.discord.com/api/webhooks/${ID}/${TOKEN}`);
  });

  it.each([
    ["plain http", `http://discord.com/api/webhooks/${ID}/${TOKEN}`],
    ["another host", `https://discord.com.evil.example/api/webhooks/${ID}/${TOKEN}`],
    ["a lookalike host", `https://evildiscord.com/api/webhooks/${ID}/${TOKEN}`],
    ["credentials", `https://user:pass@discord.com/api/webhooks/${ID}/${TOKEN}`],
    ["a port", `https://discord.com:8443/api/webhooks/${ID}/${TOKEN}`],
    ["a query", `https://discord.com/api/webhooks/${ID}/${TOKEN}?thread_id=1`],
    ["a fragment", `https://discord.com/api/webhooks/${ID}/${TOKEN}#x`],
    ["another API path", `https://discord.com/api/channels/${ID}/messages`],
    ["no token", `https://discord.com/api/webhooks/${ID}`],
    ["a short id", `https://discord.com/api/webhooks/123/${TOKEN}`],
    ["a path escape", `https://discord.com/api/webhooks/${ID}/${TOKEN}/../../x`],
    ["not a URL", "discord webhook"],
    ["too long", `https://discord.com/api/webhooks/${ID}/${"a".repeat(400)}`],
  ])("refuses %s", (_, url) => {
    expect(parseWebhookUrl(url)).toBeNull();
  });

  it("shows only the last four characters", () => {
    expect(webhookTail(`https://discord.com/api/webhooks/${ID}/${TOKEN}`)).toBe("yz12");
  });
});

describe("week due", () => {
  it("is the week just ended from Monday 08:00 Paris, the one before until then", () => {
    // Monday 14 December 2026, 07:30 in Paris (UTC+1).
    expect(dueWeek(new Date("2026-12-14T06:30:00Z"))).toEqual({ from: "2026-11-30", to: "2026-12-06", previousFrom: "2026-11-23", previousTo: "2026-11-29" });
    // 08:00 in Paris.
    expect(dueWeek(new Date("2026-12-14T07:00:00Z")).from).toBe("2026-12-07");
    // Sunday evening in Paris, still the week before.
    expect(dueWeek(new Date("2026-12-20T21:00:00Z")).from).toBe("2026-12-07");
    // Already Monday in Paris while still Sunday in UTC.
    expect(dueWeek(new Date("2026-12-20T23:30:00Z")).from).toBe("2026-12-07");
  });

  it("follows summer time", () => {
    // Monday 6 July 2026, 08:10 in Paris (UTC+2), 06:10 UTC.
    expect(dueWeek(new Date("2026-07-06T06:10:00Z")).from).toBe("2026-06-29");
    expect(dueWeek(new Date("2026-07-06T05:50:00Z")).from).toBe("2026-06-22");
  });
});

describe("report", () => {
  it("tells the change against the week before", () => {
    expect(change({ current: 112, previous: 100 })).toBe("▲ 12 %");
    expect(change({ current: 97, previous: 100 })).toBe("▼ 3 %");
    expect(change({ current: 100, previous: 100 })).toBe("=");
    expect(change({ current: 4, previous: 0 })).toBe("nouveau");
    expect(change({ current: 0, previous: 0 })).toBe("=");
  });

  it("leaves out Matomo's folded long-tail rows", () => {
    const { topPages, drops } = pageChanges(
      [{ path: "/en/heroes/ - Others", views: 900 }, { path: "/en/quiz", views: 100 }],
      [{ path: "/id/esports/players/ - Others", views: 111 }, { path: "/en/quiz", views: 90 }],
    );
    expect(topPages.map((p) => p.path)).toEqual(["/en/quiz"]);
    expect(drops).toEqual([]);
  });

  it("ranks the top pages and the biggest drops", () => {
    const { topPages, drops } = pageChanges(
      [
        { path: "/fr", views: 500 },
        { path: "/fr/heroes", views: 300 },
        { path: "/fr/tier-list", views: 40 },
        { path: "/fr", views: 20 },
      ],
      [
        { path: "/fr", views: 400 },
        { path: "/fr/tier-list", views: 200 },
        { path: "/fr/gone", views: 90 },
        { path: "/fr/tiny", views: 10 },
      ],
      2,
    );
    expect(topPages).toEqual([
      { path: "/fr", current: 520, previous: 400 },
      { path: "/fr/heroes", current: 300, previous: 0 },
    ]);
    // Small pages are noise; a page off the list counts zero.
    expect(drops).toEqual([
      { path: "/fr/tier-list", current: 40, previous: 200 },
      { path: "/fr/gone", current: 0, previous: 90 },
    ]);
  });

  const figures: WeekFigures = {
    week: { from: "2026-12-07", to: "2026-12-13", previousFrom: "2026-11-30", previousTo: "2026-12-06" },
    visits: { current: 1234, previous: 1100 },
    visitors: { current: 980, previous: 1000 },
    pageViews: { current: 4567, previous: 4567 },
    returning: { current: 0.234, previous: 0.2 },
    topPages: [{ path: "/fr/heroes", current: 300, previous: 250 }],
    drops: [{ path: "/fr/`tier`-list", current: 40, previous: 200 }],
    games: [
      { name: "Exact Gold", started: { current: 20, previous: 10 }, finished: { current: 15, previous: 10 }, unit: "finies" },
      { name: "Quiz", started: null, finished: { current: 30, previous: 40 }, unit: "quiz finis" },
    ],
    discordJoins: { current: 14, previous: 10 },
    guilds: 52,
  };

  it("builds two compact embeds in French", () => {
    const [audience, games] = buildReportEmbeds(figures, "https://mlbbdex.com");
    expect(audience.title).toBe("📊 MLBBDex · semaine du 7 déc. au 13 déc. 2026");
    expect(audience.description?.split("\n")).toEqual([
      "**Visites** · 1 234 (▲ 12 %)",
      "**Visiteurs uniques** · 980 (▼ 2 %)",
      "**Pages vues** · 4 567 (=)",
      "**Visites de fidèles** · 23 % (20 % la semaine d'avant)",
      "**Clics « rejoindre le Discord »** · 14 (▲ 40 %)",
      "**Serveurs du bot** · 52",
    ]);
    expect(audience.fields).toEqual([
      { name: "Pages les plus vues", value: "1. `/fr/heroes` · 300 (▲ 20 %)" },
      { name: "Plus fortes baisses", value: "`/fr/'tier'-list` · 200 → 40" },
    ]);
    expect(games.description).toBe("**Exact Gold** · 20 lancées, 15 finies (▲ 50 %)\n**Quiz** · 30 quiz finis (▼ 25 %)");
    expect(games.footer?.text).toBe("Comparé à la semaine du 30 nov. au 6 déc. · mlbbdex.com");
  });

  it("leaves out what is unknown", () => {
    const [audience] = buildReportEmbeds({ ...figures, visitors: null, guilds: null, returning: { current: null, previous: null }, topPages: [], drops: [] }, "https://mlbbdex.com");
    expect(audience.description).not.toMatch(/Visiteurs uniques|Serveurs|fidèles/);
    expect(audience.fields).toEqual([]);
  });

  it("stays within Discord's limits", () => {
    const long = Array.from({ length: 50 }, (_, i) => ({ path: `/fr/${"x".repeat(200)}${i}`, current: 1000 - i, previous: 2000 }));
    const [audience] = buildReportEmbeds({ ...figures, topPages: long, drops: long }, "https://mlbbdex.com");
    for (const field of audience.fields ?? []) expect(field.value.length).toBeLessThanOrEqual(1024);
    expect(audience.description!.length).toBeLessThanOrEqual(4096);
  });
});
