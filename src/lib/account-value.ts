/**
 * Account value estimator: an order of magnitude, never a price, with every factor shown so the
 * sum can be redone by hand. Account trading breaks Moonton's terms of service: the page says so.
 */

/** In the game's order: from the rarest to the most common. */
export const TIERS = ["legend", "grand", "exquisite", "deluxe", "exceptional", "common", "painted"] as const;
export type Tier = (typeof TIERS)[number];

export const POINTS: Record<Tier, number> = {
  legend: 4000,
  grand: 3000,
  exquisite: 2000,
  deluxe: 400,
  exceptional: 200,
  common: 100,
  painted: 40,
};

/** Panels the Showcase totals in points: their items are worth too different points for a count to mean much. */
export const POINT_GROUPS = ["shining", "inMatch", "outMatch"] as const;
export type PointGroup = (typeof POINT_GROUPS)[number];

/** Past this, a typo rather than a collection. */
export const MAX_GROUP_POINTS = 1_000_000;

export const DRAW_TIERS = ["legend", "grand", "exquisite"] as const satisfies readonly Tier[];
export type DrawTier = (typeof DRAW_TIERS)[number];

export const FLAT_TIERS = ["painted"] as const satisfies readonly Tier[];
export type FlatTier = (typeof FLAT_TIERS)[number];

/** The wiki's rarities are the game's frame qualities, one to one; Supreme is the Legend row. */
const RANK_TIER: Record<number, Tier> = { 1: "common", 2: "exquisite", 3: "exceptional", 4: "deluxe", 5: "grand", 6: "legend" };

export function tierOf(skin: { rarity: number }): Tier | null {
  return RANK_TIER[skin.rarity] ?? null;
}

export function pointsOf(skins: Partial<Record<Tier, number>>): number {
  return TIERS.reduce((sum, t) => sum + (skins[t] ?? 0) * POINTS[t], 0);
}

export const RANKS = [
  "warrior",
  "elite",
  "master",
  "grandmaster",
  "epic",
  "legend",
  "mythic",
  "mythic-honor",
  "mythic-glory",
  "mythic-immortal",
] as const;
export type Rank = (typeof RANKS)[number];

export const BINDINGS = ["moonton", "social", "none"] as const;
export type Binding = (typeof BINDINGS)[number];

export const CURRENCIES = ["USD", "EUR", "PHP", "IDR", "MYR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Assumptions {
  checked: string;
  usdPerDiamond: number;
  drawCost: Record<DrawTier, number>;
  drawCostSources: string[];
  flatCost: Record<FlatTier, number>;
  pointCost: Record<PointGroup, number>;
  resale: {
    low: number;
    high: number;
    rank: Record<Rank, number>;
    heroesMin: number;
    heroesMax: number;
    perEmblem: number;
    binding: Record<Binding, number>;
  };
  ratesDate: string;
  ratesSource: string;
  rates: Record<Currency, number>;
}

export interface TierCost {
  tier: Tier;
  points: number;
  count: number | null;
  priced: number;
  cost: number;
  basis: "shop" | "draw" | "flat";
}

export interface Model {
  tiers: TierCost[];
  heroes: number;
  emblems: number;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

const isDrawTier = (t: Tier): t is DrawTier => (DRAW_TIERS as readonly Tier[]).includes(t);
const isFlatTier = (t: Tier): t is FlatTier => (FLAT_TIERS as readonly Tier[]).includes(t);

/** A draw tier always takes its editorial cost, even if a few of its skins were sold in the shop. */
export function modelOf(
  skins: readonly { rarity: number; price: { dm?: number } }[],
  heroes: number,
  emblems: number,
  assumptions: Pick<Assumptions, "drawCost" | "flatCost">,
): Model {
  const groups = new Map<Tier, number[]>(TIERS.map((t) => [t, []]));
  for (const s of skins) {
    const tier = tierOf(s);
    if (tier) groups.get(tier)!.push(s.price.dm ?? 0);
  }
  return {
    heroes,
    emblems,
    tiers: TIERS.map((tier): TierCost => {
      const prices = groups.get(tier)!.filter((dm) => dm > 0);
      const base = { tier, points: POINTS[tier], priced: prices.length };
      if (isFlatTier(tier)) return { ...base, count: null, cost: assumptions.flatCost[tier], basis: "flat" };
      const count = groups.get(tier)!.length;
      if (isDrawTier(tier)) return { ...base, count, cost: assumptions.drawCost[tier], basis: "draw" };
      return { ...base, count, cost: median(prices), basis: "shop" };
    }),
  };
}

export interface Inputs {
  skins: Partial<Record<Tier, number>>;
  points: Partial<Record<PointGroup, number>>;
  rank: Rank;
  heroes: number;
  emblems: number;
  diamonds: number;
  binding: Binding;
}

export const DEFAULT_INPUTS: Inputs = { skins: {}, points: {}, rank: "epic", heroes: 0, emblems: 0, diamonds: 0, binding: "moonton" };

/** Past this, a typo rather than an account. */
export const MAX_DIAMONDS = 1_000_000;

/** The catalogue lags behind the game, so its count cannot be the bound: this only stops a typo. */
export const MAX_PER_TIER = 2000;

export interface Estimate {
  points: number;
  skinPoints: number;
  skinDiamonds: number;
  itemDiamonds: number;
  totalDiamonds: number;
  usd: number;
  factors: { rank: number; heroes: number; emblems: number; binding: number };
  /** Null when the account cannot change hands. */
  resale: { low: number; high: number } | null;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
const rounded = (n: number, decimals = 3) => Math.round(n * 10 ** decimals) / 10 ** decimals;

export function clampInputs(i: Inputs, m: Model): Inputs {
  const skins: Partial<Record<Tier, number>> = {};
  for (const t of m.tiers) {
    const n = Math.round(clamp(i.skins[t.tier] ?? 0, 0, MAX_PER_TIER));
    if (n > 0) skins[t.tier] = n;
  }
  const points: Partial<Record<PointGroup, number>> = {};
  for (const g of POINT_GROUPS) {
    const n = Math.round(clamp(i.points?.[g] ?? 0, 0, MAX_GROUP_POINTS));
    if (n > 0) points[g] = n;
  }
  return {
    skins,
    points,
    rank: (RANKS as readonly string[]).includes(i.rank) ? i.rank : DEFAULT_INPUTS.rank,
    heroes: Math.round(clamp(i.heroes, 0, m.heroes)),
    emblems: Math.round(clamp(i.emblems, 0, m.emblems)),
    diamonds: Math.round(clamp(i.diamonds, 0, MAX_DIAMONDS)),
    binding: (BINDINGS as readonly string[]).includes(i.binding) ? i.binding : DEFAULT_INPUTS.binding,
  };
}

export function estimate(input: Inputs, m: Model, a: Assumptions): Estimate {
  const i = clampInputs(input, m);
  const skinDiamonds = m.tiers.reduce((sum, t) => sum + (i.skins[t.tier] ?? 0) * t.cost, 0);
  const itemDiamonds = Math.round(POINT_GROUPS.reduce((sum, g) => sum + (i.points[g] ?? 0) * a.pointCost[g], 0));
  const skinPoints = pointsOf(i.skins);
  const totalDiamonds = skinDiamonds + itemDiamonds + i.diamonds;
  const usd = totalDiamonds * a.usdPerDiamond;
  const share = m.heroes > 0 ? i.heroes / m.heroes : 0;
  const factors = {
    rank: a.resale.rank[i.rank],
    heroes: rounded(a.resale.heroesMin + (a.resale.heroesMax - a.resale.heroesMin) * share),
    emblems: rounded(1 + a.resale.perEmblem * i.emblems),
    binding: a.resale.binding[i.binding],
  };
  const multiplier = factors.rank * factors.heroes * factors.emblems * factors.binding;
  return {
    points: skinPoints + POINT_GROUPS.reduce((sum, g) => sum + (i.points[g] ?? 0), 0),
    skinPoints,
    skinDiamonds,
    itemDiamonds,
    totalDiamonds,
    usd,
    factors,
    resale: multiplier > 0 && usd > 0 ? { low: usd * a.resale.low * multiplier, high: usd * a.resale.high * multiplier } : null,
  };
}

export const convert = (usd: number, currency: Currency, a: Pick<Assumptions, "rates">) => usd * a.rates[currency];

/** Two significant figures: an estimate shown to the cent would claim a precision it does not have. */
export function roughly(n: number): number {
  if (!Number.isFinite(n) || n === 0) return 0;
  const magnitude = 10 ** (Math.floor(Math.log10(Math.abs(n))) - 1);
  return Math.round(n / magnitude) * magnitude;
}

/** Counts only: no name, no account id. */
export function writeParams(i: Inputs, currency: Currency): string {
  const p = new URLSearchParams();
  const skins = TIERS.filter((t) => (i.skins[t] ?? 0) > 0).map((t) => `${t}.${i.skins[t]}`);
  if (skins.length) p.set("s", skins.join(","));
  const points = POINT_GROUPS.filter((g) => (i.points[g] ?? 0) > 0).map((g) => `${g}.${i.points[g]}`);
  if (points.length) p.set("p", points.join(","));
  if (i.rank !== DEFAULT_INPUTS.rank) p.set("r", i.rank);
  if (i.heroes) p.set("h", String(i.heroes));
  if (i.emblems) p.set("e", String(i.emblems));
  if (i.diamonds) p.set("d", String(i.diamonds));
  if (i.binding !== DEFAULT_INPUTS.binding) p.set("b", i.binding);
  if (currency !== "USD") p.set("c", currency);
  const query = p.toString();
  return query ? `?${query}` : "";
}

const integer = (v: string | null) => {
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
};

/** Tiers of earlier versions of the page are dropped rather than guessed. */
export function readParams(search: string): { inputs: Inputs; currency: Currency } {
  const p = new URLSearchParams(search);
  const skins: Partial<Record<Tier, number>> = {};
  for (const part of (p.get("s") ?? "").split(",")) {
    const [tier, n] = part.split(".");
    if ((TIERS as readonly string[]).includes(tier) && integer(n ?? null) > 0) skins[tier as Tier] = integer(n);
  }
  const points: Partial<Record<PointGroup, number>> = {};
  for (const part of (p.get("p") ?? "").split(",")) {
    const [group, n] = part.split(".");
    if ((POINT_GROUPS as readonly string[]).includes(group) && integer(n ?? null) > 0) points[group as PointGroup] = integer(n);
  }
  const rank = p.get("r") ?? "";
  const binding = p.get("b") ?? "";
  const currency = p.get("c") ?? "";
  return {
    inputs: {
      skins,
      points,
      rank: (RANKS as readonly string[]).includes(rank) ? (rank as Rank) : DEFAULT_INPUTS.rank,
      heroes: integer(p.get("h")),
      emblems: integer(p.get("e")),
      diamonds: integer(p.get("d")),
      binding: (BINDINGS as readonly string[]).includes(binding) ? (binding as Binding) : DEFAULT_INPUTS.binding,
    },
    currency: (CURRENCIES as readonly string[]).includes(currency) ? (currency as Currency) : "USD",
  };
}

/** `unmapped` counts saved skins with no tier; original skins are not counted, as in the game. */
export function countsFromCollection(
  owned: { heros: readonly string[]; skins: readonly string[] },
  catalog: { heroes: readonly { slug: string }[]; skins: readonly { id: string; rarity: number }[] },
): { skins: Partial<Record<Tier, number>>; heroes: number; unmapped: number } {
  const byId = new Map(catalog.skins.map((s) => [s.id, s]));
  const skins: Partial<Record<Tier, number>> = {};
  let unmapped = 0;
  for (const id of new Set(owned.skins)) {
    const s = byId.get(id);
    if (s?.rarity === 0) continue;
    const tier = s ? tierOf(s) : null;
    if (tier) skins[tier] = (skins[tier] ?? 0) + 1;
    else unmapped += 1;
  }
  const slugs = new Set(catalog.heroes.map((h) => h.slug));
  return { skins, heroes: owned.heros.filter((h) => slugs.has(h)).length, unmapped };
}
