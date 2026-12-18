import { describe, expect, it } from "vitest";
import draftSpy from "@/data/daily-games/draft-spy.json";
import exactGold from "@/data/daily-games/exact-gold.json";
import pickBan from "@/data/daily-games/pick-ban.json";
import { GET } from "@/app/daily-games/[file]/route";
import { LOCALES } from "@/i18n/config";
import { keyValue } from "@/i18n/hero-data";
import {
  DAILY_GAMES,
  drawPractice,
  EMPTY_GRID,
  GAMES_EPOCH,
  gameNumber,
  goldGap,
  GOLD_ATTEMPTS,
  goldRight,
  goldRows,
  pickBanRows,
  pickBanScore,
  PRACTICE_PUZZLES,
  spyRight,
  spyRows,
  type DraftSpyPuzzle,
  type ExactGoldPuzzle,
  type PickBanPuzzle,
} from "@/lib/daily-games";
import { exactGoldItems } from "@/lib/daily-games-data";
import { mlbbdleRoster } from "@/lib/mlbbdle-data";
import { dayUtc, shiftDay } from "@/lib/quiz";
import { extend } from "../../scripts/daily-games.mjs";
import * as spyScript from "../../scripts/daily-games/draft-spy.mjs";
import * as goldScript from "../../scripts/daily-games/exact-gold.mjs";
import { keyOf } from "../../scripts/daily-games/heroes.mjs";
import * as gridScript from "../../scripts/daily-games/pick-ban.mjs";

/** Days that may still be redrawn, and practice: these must hold with today's data. Played days are frozen. */
const FILES = {
  "pick-ban": [pickBan, gridScript],
  "draft-spy": [draftSpy, spyScript],
  "exact-gold": [exactGold, goldScript],
} as const;
const today = dayUtc(new Date());
const open = (file: object) => Object.entries(file).filter(([key]) => key.startsWith("practice") || key > shiftDay(today, 1));

describe("frozen puzzles", () => {
  it.each(DAILY_GAMES)("%s: every puzzle to come holds, and no day is missing", async (id) => {
    const [file, game] = FILES[id];
    const data = await game.load();
    for (const [key, puzzle] of open(file)) expect(game.check(puzzle as never, data as never), `${id} ${key}`).toBeNull();
    const days = Object.keys(file).filter((k) => !k.startsWith("practice"));
    days.slice(1).forEach((day, i) => expect(day).toBe(shiftDay(days[i], 1)));
    expect(Object.keys(file).length - days.length).toBe(PRACTICE_PUZZLES);
  });

  it("only asks about heroes, traits and items the page can name, in every language", () => {
    for (const locale of LOCALES) {
      const { heroes, labels } = mlbbdleRoster(locale);
      const known = new Set(heroes.map((h) => h.slug));
      for (const p of Object.values(pickBan as unknown as Record<string, PickBanPuzzle>)) {
        for (const c of p.criteria) if (!/^(since|until)\./.test(c)) expect(labels[c], c).toBeTruthy();
        for (const slug of [...p.bans, ...p.answers.flat(), ...p.solution]) expect(known.has(slug), slug).toBe(true);
      }
      for (const p of Object.values(draftSpy as unknown as Record<string, DraftSpyPuzzle>)) {
        for (const clue of p.clues) if ("trait" in clue) expect(labels[clue.trait], clue.trait).toBeTruthy();
        for (const slug of p.suspects.flat()) expect(known.has(slug), slug).toBe(true);
      }
      const items = exactGoldItems(locale);
      for (const p of Object.values(exactGold as unknown as Record<string, ExactGoldPuzzle>))
        for (const o of p.items) expect(items[o.slug]?.icon, o.slug).toBeTruthy();
    }
  });

  it("uses the site's own hero keys", () => {
    for (const value of ["Moniyan Empire", "Phyiscal", "Laboratory 1718", "Mana"]) expect(keyOf(value)).toBe(keyValue(value));
  });
});

describe("extending the files", () => {
  const game = {
    check: (p: { v: number }, data: number) => (p.v === data ? null : "changed"),
    draw: (_day: string, data: number) => ({ v: data }),
  };
  const run = (existing: object, data: number, day: string) =>
    extend(existing, game, data, day, { horizon: 3, kept: 2, epoch: "2026-12-16", practice: 1 }).puzzles as Record<string, { v: number }>;

  it("never changes today's or tomorrow's puzzle, redraws later ones, drops old days", () => {
    const first = run({}, 1, "2026-12-16");
    expect(Object.keys(first)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "practice-1"]);
    const next = run(first, 2, "2026-12-17");
    expect(next["2026-12-17"].v).toBe(1);
    expect(next["2026-12-18"].v).toBe(1);
    expect(next["2026-12-19"].v).toBe(2);
    expect(next["2026-12-20"].v).toBe(2);
    expect(next["practice-1"].v).toBe(2);
    expect(run(next, 2, "2026-12-20")["2026-12-17"]).toBeUndefined();
  });
});

describe("playing", () => {
  it("numbers the days from the first one", () => {
    expect(gameNumber(GAMES_EPOCH)).toBe(1);
    expect(gameNumber(shiftDay(GAMES_EPOCH, 11))).toBe(12);
  });

  it("scores a grid: right cells, mistakes and cells given up", () => {
    const p = (pickBan as unknown as Record<string, PickBanPuzzle>)["practice-1"];
    expect(pickBanScore(p, p.solution)).toBe(9);
    expect(pickBanScore(p, EMPTY_GRID)).toBe(0);
    const grid = p.solution.map((s, i) => (i === 4 ? p.bans[0] : i === 8 ? "" : s));
    expect(pickBanScore(p, grid)).toBe(7);
    expect(pickBanRows(p, grid)).toEqual(["🟩🟩🟩", "🟩🟥🟩", "🟩🟩🟥"]);
  });

  it("counts right suspects and draws the attempts", () => {
    const p = (draftSpy as unknown as Record<string, DraftSpyPuzzle>)["practice-1"];
    const wrong = p.answer.map((s, i) => (i === 2 ? p.suspects[2].find((x) => x !== s)! : s));
    expect(spyRight(p, wrong)).toBe(4);
    expect(spyRows(p, [wrong, p.answer])).toEqual(["🟩🟩🟥🟩🟩", "🟩🟩🟩🟩🟩"]);
  });

  it("tells the gold over or short, and how many items are right", () => {
    const p: ExactGoldPuzzle = {
      theme: "all",
      budget: 60,
      items: [10, 20, 30, 40].map((price) => ({ slug: `i${price}`, price })),
      answer: ["i10", "i20", "i30"],
    };
    expect(goldGap(p, ["i20", "i30", "i40"])).toBe(30);
    expect(goldGap(p, ["i10", "i20"])).toBe(-30);
    expect(goldRight(p, ["i20", "i30", "i40"])).toBe(2);
    expect(goldRight(p, [...p.answer].reverse())).toBe(3);
    expect(goldRows(p, [["i20", "i30", "i40"], ["i40", "i10", "i20"], p.answer])).toEqual(["🟩🟩⬛ 🔺", "🟩🟩⬛ 🔺", "🟩🟩🟩"]);
    expect(goldRows(p, [["i10", "i20"]])).toEqual(["🟩🟩⬛ 🔻"]);
    expect(GOLD_ATTEMPTS).toBe(5);
  });

  it("draws a practice puzzle that was not just played", () => {
    const recent = Array.from({ length: PRACTICE_PUZZLES - 1 }, (_, i) => i + 1);
    expect(drawPractice(recent)).toBe(PRACTICE_PUZZLES);
    expect(drawPractice([], () => 0)).toBe(1);
  });
});

describe("the puzzle route", () => {
  const ask = (file: string) => GET(new Request(`http://localhost/daily-games/${file}`), { params: Promise.resolve({ file }) });

  it("serves the days up to tomorrow and the practice puzzles, nothing else", async () => {
    for (const id of DAILY_GAMES) {
      expect((await ask(`${id}-${today}.json`)).status, `${id} ${today}`).toBe(200);
      expect((await ask(`${id}-practice-1.json`)).status).toBe(200);
      expect((await ask(`${id}-${shiftDay(today, 2)}.json`)).status).toBe(404);
      expect((await ask(`${id}-practice-999.json`)).status).toBe(404);
    }
    expect((await ask(`pick-ban-${shiftDay(GAMES_EPOCH, -1)}.json`)).status).toBe(404);
    expect((await ask(`other-${today}.json`)).status).toBe(404);
    expect((await ask("__proto__-practice-1.json")).status).toBe(404);
  });
});
