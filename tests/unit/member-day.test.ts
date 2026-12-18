import { describe, expect, it } from "vitest";
import { DAILY_GAMES, type DailyGameId } from "@/lib/daily-games";
import { DAILY_ORDER, dailyRun, dayState, leftToday, RUN_EMPTY, summaryText, type DailyGame, type DayStats, type Run } from "@/lib/member-day";
import { STATS_EMPTY, type StatsQuiz } from "@/lib/quiz";

/** The home's member block: which daily games are left today, and the streaks. */

const DAY = "2026-12-17";
const played = (dernier: string, serie: number, meilleure = serie): StatsQuiz => ({ joues: serie, serie, meilleure, dernier, distribution: [] });

function stats(over: Partial<{ quiz: StatsQuiz; dle: StatsQuiz[]; others: Partial<Record<DailyGameId, StatsQuiz>>; any: Run }> = {}): DayStats {
  return {
    any: over.any ?? RUN_EMPTY,
    quiz: over.quiz ?? STATS_EMPTY,
    dle: over.dle ?? [STATS_EMPTY, STATS_EMPTY],
    others: { ...(Object.fromEntries(DAILY_GAMES.map((id) => [id, STATS_EMPTY])) as Record<DailyGameId, StatsQuiz>), ...over.others },
  };
}

describe("member day", () => {
  it("lists every game for someone who played nothing", () => {
    const state = dayState(stats(), DAY);
    expect(leftToday(state)).toEqual(DAILY_ORDER);
    expect(state).toMatchObject({ streak: 0, best: 0, dle: 0 });
  });

  it("counts MLBBdle as done only with both modes solved", () => {
    const one = dayState(stats({ dle: [played(DAY, 3), STATS_EMPTY] }), DAY);
    expect(one.dle).toBe(1);
    expect(leftToday(one)).toContain("mlbbdle");
    const both = dayState(stats({ dle: [played(DAY, 3), played(DAY, 1)] }), DAY);
    expect(leftToday(both)).not.toContain("mlbbdle");
  });

  it("leaves out the games finished today, keeps yesterday's", () => {
    const state = dayState(stats({ quiz: played(DAY, 2), others: { "pick-ban": played("2026-12-16", 1) } }), DAY);
    expect(leftToday(state)).toEqual(DAILY_ORDER.filter((g) => g !== "quiz"));
  });

  it("everything done: nothing left", () => {
    const today = played(DAY, 1);
    const state = dayState(stats({ quiz: today, dle: [today, today], others: { "pick-ban": today, "draft-spy": today, "exact-gold": today } }), DAY);
    expect(leftToday(state)).toEqual([]);
  });

  it("one streak across the games: any game finished counts the day", () => {
    const state = dayState(
      stats({ quiz: played("2026-12-16", 5, 9), dle: [played(DAY, 2), STATS_EMPTY], others: { "exact-gold": played("2026-12-10", 12) } }),
      DAY,
    );
    // Quiz 12→16 and MLBBdle 16→17 chain; Exact Gold's 12 ended on the 10th, a day short of joining them.
    expect(state.streak).toBe(6);
    expect(state.best).toBe(12);
  });

  it("keeps running from yesterday until today is played, then stops after a missed day", () => {
    const yesterday = stats({ others: { "pick-ban": played("2026-12-16", 3) } });
    expect(dayState(yesterday, DAY).streak).toBe(3);
    expect(dayState(yesterday, "2026-12-18").streak).toBe(0);
  });

  it("remembers the run once a game's own streak has broken", () => {
    // The quiz restarted today after a day off; that day was bridged by Pick & Ban, whose own run is long gone.
    const before = dailyRun(stats({ quiz: played("2026-12-15", 4), others: { "pick-ban": played("2026-12-16", 1) } }), "2026-12-16");
    expect(before).toEqual({ serie: 5, meilleure: 5, dernier: "2026-12-16" });
    const after = stats({ quiz: played(DAY, 1, 4), others: { "pick-ban": played("2026-12-16", 1) }, any: before });
    expect(dayState(after, DAY).streak).toBe(6);
    expect(dayState({ ...after, any: RUN_EMPTY, others: stats().others }, DAY).streak).toBe(1);
  });

  it("writes today's summary without spoilers", () => {
    const today = played(DAY, 1);
    const state = dayState(stats({ quiz: today, dle: [today, STATS_EMPTY], others: { "exact-gold": today }, any: { serie: 12, meilleure: 12, dernier: DAY } }), DAY);
    const names = Object.fromEntries(DAILY_ORDER.map((g) => [g, g.toUpperCase()])) as Record<DailyGame, string>;
    expect(summaryText({ date: "17/12", state, names, url: "https://mlbbdex.com/fr/games" })).toBe(
      ["MLBBDex 17/12 · 2/5 🔥12", "🟨 MLBBDLE 1/2", "✅ QUIZ", "⬜ PICK-BAN", "⬜ DRAFT-SPY", "✅ EXACT-GOLD", "https://mlbbdex.com/fr/games"].join("\n"),
    );
  });
});
