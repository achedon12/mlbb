/**
 * Draw odds: P(T > n) = (1 - p)^n until the pity N, so E[T] = (1 - (1 - p)^N) / p. Powers go through
 * `log1p`/`expm1`: for p = 0.01 %, 1 - 0.9999^n computed directly loses half its significant digits.
 */

/** Beyond these bounds, a typo rather than a real event. */
export const LIMITS = {
  cost: 100_000,
  tenCost: 1_000_000,
  pity: 100_000,
  budget: 1_000_000_000,
  draws: 1_000_000,
  minChance: 0.0001,
} as const;

const EPSILON = 1e-12;

export interface DrawEvent {
  cost: number;
  tenCost: number | null;
  chance: number;
  pity: number | null;
}

/** Every site language's thousands separators are ignored: "3,000", "3.000" and "3 000" read as 3000. */
export function parseInteger(input: string): number | null {
  const text = input.replace(/[\s\u00a0\u202f.,'’]/g, "");
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) ? value : null;
}

export function parsePercent(input: string): number | null {
  const text = input.trim().replace(/[\s\u00a0\u202f%]/g, "").replace(",", ".");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export type DrawField = "cost" | "tenCost" | "chance" | "pity" | "budget" | "draws";

const isIntegerIn = (v: number | null, min: number, max: number) =>
  v !== null && Number.isInteger(v) && v >= min && v <= max;

export function validateEvent(e: DrawEvent): DrawField[] {
  const errors: DrawField[] = [];
  if (!isIntegerIn(e.cost, 1, LIMITS.cost)) errors.push("cost");
  if (e.tenCost !== null && !isIntegerIn(e.tenCost, 1, LIMITS.tenCost)) errors.push("tenCost");
  if (!(Number.isFinite(e.chance) && e.chance >= LIMITS.minChance && e.chance <= 100)) errors.push("chance");
  if (e.pity !== null && !isIntegerIn(e.pity, 1, LIMITS.pity)) errors.push("pity");
  return errors;
}

export function tenDrawCountry(e: DrawEvent): boolean {
  return e.tenCost !== null && e.tenCost < 10 * e.cost;
}

const logMiss = (e: DrawEvent) => Math.log1p(-e.chance / 100);

export function chanceWithin(n: number, e: DrawEvent): number {
  if (n <= 0) return 0;
  if (e.pity !== null && n >= e.pity) return 1;
  if (e.chance >= 100) return 1;
  return -Math.expm1(n * logMiss(e));
}

export function expectedDraws(e: DrawEvent): number {
  const p = e.chance / 100;
  if (p >= 1) return 1;
  if (e.pity === null) return 1 / p;
  return -Math.expm1(e.pity * logMiss(e)) / p;
}

/** E[ceil(T/10)]: a geometric series of ratio (1 - p)^10, cut at the pity. */
export function expectedTenDraws(e: DrawEvent): number {
  if (e.chance >= 100) return 1;
  const ratio = 10 * logMiss(e);
  const oneMinusRatio = -Math.expm1(ratio);
  if (e.pity === null) return 1 / oneMinusRatio;
  const terms = Math.ceil(e.pity / 10);
  return -Math.expm1(terms * ratio) / oneMinusRatio;
}

/** One more 10-draw when it costs less than the singles left (9 draws at 50 versus a 10-draw at 450). */
export function diamondsFor(n: number, e: DrawEvent): number {
  if (n <= 0) return 0;
  if (!tenDrawCountry(e)) return n * e.cost;
  const ten = e.tenCost!;
  const full = Math.floor(n / 10);
  return Math.min(full * ten + (n % 10) * e.cost, Math.ceil(n / 10) * ten);
}

export function drawsForBudget(budget: number, e: DrawEvent): number {
  if (budget <= 0) return 0;
  if (!tenDrawCountry(e)) return Math.floor(budget / e.cost);
  const ten = e.tenCost!;
  return 10 * Math.floor(budget / ten) + Math.floor((budget % ten) / e.cost);
}

export function drawsForChance(target: number, e: DrawEvent): number {
  if (target <= 0) return 0;
  if (e.chance >= 100) return 1;
  const reached = (n: number) => chanceWithin(n, e) >= target - EPSILON;
  let n = target >= 1 ? Infinity : Math.max(1, Math.ceil(Math.log1p(-target) / logMiss(e)));
  if (e.pity !== null) n = Math.min(n, e.pity);
  if (!Number.isFinite(n)) return Infinity;
  while (n > 1 && reached(n - 1)) n--;
  while (!reached(n)) n++;
  return n;
}

export const MILESTONES = [0.5, 0.9, 0.99] as const;

export interface Milestone {
  target: number;
  draws: number;
  diamonds: number;
}

export interface Analysis {
  draws: number;
  diamonds: number;
  chance: number;
  expectedDraws: number;
  expectedDiamondsSingle: number;
  expectedDiamondsTen: number | null;
  milestones: Milestone[];
}

export type Goal = { type: "budget"; diamonds: number } | { type: "draws"; count: number };

export type Result = { state: "invalid"; errors: DrawField[] } | ({ state: "ok" } & Analysis);

export function analyze(e: DrawEvent, goal: Goal): Result {
  const errors = validateEvent(e);
  if (goal.type === "budget" && !isIntegerIn(goal.diamonds, 0, LIMITS.budget)) errors.push("budget");
  if (goal.type === "draws" && !isIntegerIn(goal.count, 1, LIMITS.draws)) errors.push("draws");
  if (errors.length) return { state: "invalid", errors };

  const draws = goal.type === "budget" ? drawsForBudget(goal.diamonds, e) : goal.count;
  const expected = expectedDraws(e);
  return {
    state: "ok",
    draws,
    diamonds: diamondsFor(draws, e),
    chance: chanceWithin(draws, e),
    expectedDraws: expected,
    expectedDiamondsSingle: expected * e.cost,
    expectedDiamondsTen: tenDrawCountry(e) ? expectedTenDraws(e) * e.tenCost! : null,
    milestones: MILESTONES.map((target) => {
      const n = drawsForChance(target, e);
      return { target, draws: n, diamonds: diamondsFor(n, e) };
    }),
  };
}

/** Copied from the wiki with the page's last edit date, so the player can check: rules change. */
export interface Preset {
  key: "aurora" | "newArrivalSkin" | "newArrivalHero";
  name: string;
  event: DrawEvent;
  source: string;
  checked: string;
}

export const PRESETS: readonly Preset[] = [
  {
    // 10 Lucky Points per draw, capped at 90: the 10th draw is guaranteed.
    key: "aurora",
    name: "Aurora Summon",
    event: { cost: 50, tenCost: 450, chance: 1, pity: 10 },
    source: "https://mobilelegends.fandom.com/wiki/Aurora_Summon",
    checked: "2025-04-11",
  },
  {
    key: "newArrivalSkin",
    name: "New Arrival Shop",
    event: { cost: 10, tenCost: 90, chance: 1.38, pity: 160 },
    source: "https://mobilelegends.fandom.com/wiki/New_Arrival_Shop",
    checked: "2025-07-04",
  },
  {
    key: "newArrivalHero",
    name: "New Arrival Shop",
    event: { cost: 10, tenCost: 90, chance: 1, pity: 160 },
    source: "https://mobilelegends.fandom.com/wiki/New_Arrival_Shop",
    checked: "2025-07-04",
  },
];

export const CRYSTAL_SOURCE = "https://mobilelegends.fandom.com/wiki/Crystal_of_Aurora";

export const OUT_OF_MODEL_SOURCES = [
  { name: "Grand Collection", url: "https://mobilelegends.fandom.com/wiki/Grand_Collection" },
  { name: "Zodiac", url: "https://mobilelegends.fandom.com/wiki/Zodiac" },
  { name: "Magic Wheel", url: "https://mobilelegends.fandom.com/wiki/Magic_Wheel" },
] as const;

/** Keeps the point just before the pity, or the curve would slope up instead of jumping. */
export function curve(e: DrawEvent, upTo: number, points = 120): { n: number; p: number }[] {
  const max = Math.max(1, Math.round(upTo));
  const step = Math.max(1, max / points);
  const ns = new Set<number>([0, max]);
  for (let x = 0; x <= max; x += step) ns.add(Math.round(x));
  if (e.pity !== null && e.pity <= max) {
    ns.add(e.pity - 1);
    ns.add(e.pity);
  }
  return [...ns].sort((a, b) => a - b).map((n) => ({ n, p: chanceWithin(n, e) }));
}
