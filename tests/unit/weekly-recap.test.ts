import { describe, expect, it } from "vitest";
import { mostPickedHero, recapKey, recapLeaders, recapPredictors, recordedMembers } from "@/lib/bot/recap";
import { ANNOUNCEMENT_TYPES, checkAgainstGuild, settingsInput, settingsRow, settingsView, type SettingsInput } from "@/lib/bot/settings";
import type { ScoredPrediction } from "@/lib/predictions/logic";

const WEEK = "2026-12-14";
const CHANNEL = "111111111111111111";

const series = (start: string, pickRate: (number | null)[]) => ({ all: { start, winRate: [], banRate: [], pickRate } });

describe("weekly recap", () => {
  it("picks the hero with the highest mean pick rate over the week's measured days", () => {
    const trends = {
      // Only the week counts: the huge rate before Monday is left out.
      layla: series("2026-12-12", [9, 9, 1, 1, 1, 1, 1, 1, 1]),
      miya: series("2026-12-14", [2, null, 3, 2.5]),
      ghost: series("2026-12-14", [50]),
    };
    expect(mostPickedHero(trends, { layla: "Layla", miya: "Miya" }, WEEK)).toEqual({ slug: "miya", name: "Miya", pickRate: 2.5 });
    expect(mostPickedHero({ layla: series("2026-11-01", [5]) }, { layla: "Layla" }, WEEK)).toBeNull();
    expect(mostPickedHero({}, {}, WEEK)).toBeNull();
  });

  it("keeps the daily games podium with points", () => {
    const rows = [
      { discordUserId: "1", discordUserName: "A", day: "2026-12-14", game: "mlbbdle-classic", score: 1 },
      { discordUserId: "2", discordUserName: "B", day: "2026-12-15", game: "quiz", score: 3 },
      { discordUserId: "3", discordUserName: "C", day: "2026-12-16", game: "quiz", score: 1 },
      { discordUserId: "4", discordUserName: "D", day: "2026-12-16", game: "quiz", score: 0 },
      // Last week: not counted.
      { discordUserId: "5", discordUserName: "E", day: "2026-12-13", game: "quiz", score: 9 },
    ];
    expect(recapLeaders(rows, WEEK).map((e) => [e.discordUserName, e.points])).toEqual([
      ["A", 10],
      ["B", 6],
      ["C", 2],
    ]);
  });

  it("ranks the week's predictors, nobody without a point", () => {
    const p = (id: string, pick: 1 | 2): ScoredPrediction => ({
      discordUserId: id,
      discordUserName: `P${id}`,
      pick,
      scoreA: null,
      scoreB: null,
      updatedAt: new Date(0),
      result: { winner: 1, scoreA: 2, scoreB: 0 },
    });
    expect(recapPredictors([p("1", 1), p("2", 2), p("3", 1)]).map((s) => [s.discordUserName, s.points])).toEqual([
      ["P1", 1],
      ["P3", 1],
    ]);
  });

  it("reads the member count saved with last week's recap", () => {
    expect(recapKey("123456789012345678", WEEK)).toBe("recap:123456789012345678:2026-12-14");
    expect(recordedMembers({ members: 120, messageId: "1" })).toBe(120);
    expect(recordedMembers({ members: "120" })).toBeNull();
    expect(recordedMembers(null)).toBeNull();
  });
});

describe("weekly recap setting", () => {
  const input = (): SettingsInput => ({
    announcements: Object.fromEntries(ANNOUNCEMENT_TYPES.map((t) => [t, { channelId: null, roleId: null }])) as SettingsInput["announcements"],
    dailyMlbbdleChannelId: null,
    dailyQuizChannelId: null,
    dailyPickBanChannelId: null,
    dailyDraftSpyChannelId: null,
    dailyExactGoldChannelId: null,
    botUpdates: { off: false, channelId: null },
    dailyHourUtc: 12,
    welcome: { channelId: null, message: null },
    goodbye: { channelId: null, message: null },
    autoRoles: { roleIds: [], botRoleIds: [] },
  });

  it("is off by default and read from the row", () => {
    expect(settingsView("123456789012345678", null).weeklyRecapChannelId).toBeNull();
    const row = { ...settingsRow(input()), weeklyRecapChannelId: CHANNEL };
    expect(settingsView("123456789012345678", row).weeklyRecapChannelId).toBe(CHANNEL);
  });

  it("is left alone by a dashboard save that does not send it", () => {
    const parsed = settingsInput.parse(input());
    expect(settingsRow(parsed)).not.toHaveProperty("weeklyRecapChannelId");
    expect(settingsRow(settingsInput.parse({ ...input(), weeklyRecapChannelId: null })).weeklyRecapChannelId).toBeNull();
    expect(settingsRow(settingsInput.parse({ ...input(), weeklyRecapChannelId: CHANNEL })).weeklyRecapChannelId).toBe(CHANNEL);
  });

  it("must be one of the server's channels", () => {
    const value = settingsInput.parse({ ...input(), weeklyRecapChannelId: CHANNEL });
    expect(checkAgainstGuild(value, new Set(), new Set())).toEqual({ ok: false, field: "weeklyRecapChannelId" });
    expect(checkAgainstGuild(value, new Set([CHANNEL]), new Set()).ok).toBe(true);
  });
});
