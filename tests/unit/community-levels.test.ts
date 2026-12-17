import { describe, expect, it } from "vitest";
import { currentStreak, levelOf, milestoneOf, needsReminder, NO_ACTIVITY, xpForLevel, xpOf } from "@/lib/community-levels/logic";
import { levelRoles } from "@/lib/community-levels/store";
import { settingsInput, settingsRow, settingsView } from "@/lib/bot/settings";

/** Activity levels: XP from the activity, the level curve, milestones and streaks. */

describe("activity XP", () => {
  it("counts games, predictions, groups and challenges, never chat", () => {
    expect(xpOf(NO_ACTIVITY)).toBe(0);
    expect(xpOf({ ...NO_ACTIVITY, plays: 3, quickSolves: 1, quizRight: 4 })).toBe(30 + 5 + 8);
    expect(xpOf({ ...NO_ACTIVITY, predictions: 2, exactScores: 1 })).toBe(40);
    expect(xpOf({ ...NO_ACTIVITY, lfgGroups: 1, challengeEntries: 2, challengeWins: 1 })).toBe(20 + 50 + 75);
  });
});

describe("level curve", () => {
  it("costs 75 + 15 × L to go from L to L + 1", () => {
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(1)).toBe(75);
    expect(xpForLevel(2)).toBe(75 + 90);
    for (let l = 0; l < 60; l++) expect(xpForLevel(l + 1) - xpForLevel(l)).toBe(75 + 15 * l);
  });

  it("gives the level, its bounds and the milestone", () => {
    expect(levelOf(0)).toEqual({ level: 0, xp: 0, levelXp: 0, nextXp: 75, milestone: 0 });
    expect(levelOf(74).level).toBe(0);
    expect(levelOf(75).level).toBe(1);
    const five = levelOf(xpForLevel(5));
    expect(five).toMatchObject({ level: 5, milestone: 5 });
    expect(levelOf(xpForLevel(12) + 1)).toMatchObject({ level: 12, milestone: 10 });
  });

  it("maps levels to milestones", () => {
    expect([4, 5, 9, 10, 19, 20, 34, 35, 49, 50, 99].map(milestoneOf)).toEqual([0, 5, 5, 10, 10, 20, 20, 35, 35, 50, 50]);
  });
});

describe("streaks", () => {
  const days = ["2026-12-14", "2026-12-15", "2026-12-16"];

  it("runs to today, or to yesterday while today is not played", () => {
    expect(currentStreak(days, "2026-12-17")).toEqual({ days: 3, playedToday: false });
    expect(currentStreak([...days, "2026-12-17"], "2026-12-17")).toEqual({ days: 4, playedToday: true });
    expect(currentStreak(days, "2026-12-18")).toEqual({ days: 0, playedToday: false });
  });

  it("reminds a streak of 3 days or more, only before today's game", () => {
    expect(needsReminder(days, "2026-12-17")).toBe(3);
    expect(needsReminder(days.slice(1), "2026-12-17")).toBeNull();
    expect(needsReminder([...days, "2026-12-17"], "2026-12-17")).toBeNull();
  });
});

describe("levels settings", () => {
  it("keeps only milestone roles with a valid id", () => {
    expect(levelRoles({ "5": "123456789012345678", "6": "123456789012345678", "10": "x" })).toEqual({ "5": "123456789012345678" });
    expect(levelRoles(null)).toEqual({});
  });

  it("is off by default, and a save without them leaves them alone", () => {
    expect(settingsView("123456789012345678", null).levels).toEqual({ on: false, channelId: null, streakReminders: false });
    const base = {
      announcements: { patches: { channelId: null, roleId: null }, skins: { channelId: null, roleId: null }, events: { channelId: null, roleId: null }, advanceServer: { channelId: null, roleId: null }, esports: { channelId: null, roleId: null } },
      dailyMlbbdleChannelId: null,
      dailyQuizChannelId: null,
      dailyHourUtc: 12,
      welcome: { channelId: null, message: null },
      goodbye: { channelId: null, message: null },
      autoRoles: { roleIds: [], botRoleIds: [] },
    };
    const without = settingsInput.parse(base);
    expect("levelsOn" in settingsRow(without)).toBe(false);
    const withLevels = settingsInput.parse({ ...base, levels: { on: true, channelId: "123456789012345678", streakReminders: true } });
    expect(settingsRow(withLevels)).toMatchObject({ levelsOn: true, levelUpChannelId: "123456789012345678", streakRemindersOn: true });
  });
});
