import {
  DEFENSE_CONSTANT,
  effectiveHp,
  totalDefense,
  type SimCatalog,
  type SimHero,
  type SimResult,
  type SimulatorData,
} from "./build-simulator";

/**
 * Reuses the simulator's defense rules so the two tools cannot disagree. Skill damage is left out on purpose:
 * the wiki gives ranges without levels and rarely a scaling, so any figure would be made up.
 */

export type HitKind = "physical" | "magic" | "true";

export interface Penetration {
  flat: number;
  percent: number;
}

export interface AttackerStats {
  physicalAttack: number;
  critChance: number;
  critDamage: number;
  physicalPen: Penetration;
  magicPen: Penetration;
}

export interface DefenderStats {
  hp: number;
  physicalDefense: number;
  magicDefense: number;
}

export interface HitOutcome {
  kind: HitKind;
  raw: number;
  /** Null for true damage, which ignores it. */
  defense: number | null;
  /** 1 for true damage, up to 2 at -60 defense. */
  multiplier: number;
  damage: number;
  hitsToKill: number | null;
  effectiveHp: number;
}

export interface BasicAttackOutcome {
  normal: HitOutcome;
  crit: HitOutcome | null;
  average: number;
}

const clampPercent = (p: number) => Math.min(100, Math.max(0, p));

export function attackerFrom(r: SimResult): AttackerStats | null {
  const s = r.stats;
  if (s.physicalAttack.value === null) return null;
  return {
    physicalAttack: s.physicalAttack.value,
    critChance: s.critChance.value ?? 0,
    critDamage: s.critDamage.value ?? 0,
    physicalPen: { flat: s.physicalPenFlat.value ?? 0, percent: s.physicalPenPercent.value ?? 0 },
    magicPen: { flat: s.magicPenFlat.value ?? 0, percent: s.magicPenPercent.value ?? 0 },
  };
}

export function defenderFrom(r: SimResult): DefenderStats | null {
  const { hp, physicalDefense, magicDefense } = r.stats;
  if (hp.value === null || physicalDefense.value === null || magicDefense.value === null) return null;
  return { hp: hp.value, physicalDefense: physicalDefense.value, magicDefense: magicDefense.value };
}

/** The margin keeps a whole division from rounding up to one hit too many through floating point. */
export function hitsToKill(hp: number, damage: number): number | null {
  if (!(damage > 0) || !Number.isFinite(damage)) return null;
  if (hp <= 0) return 0;
  return Math.max(1, Math.ceil(hp / damage - 1e-9));
}

export function hit(raw: number, kind: HitKind, attacker: AttackerStats, defender: DefenderStats): HitOutcome {
  const amount = Math.max(0, raw);
  let defense: number | null = null;
  let multiplier = 1;
  if (kind !== "true") {
    const pen = kind === "physical" ? attacker.physicalPen : attacker.magicPen;
    const base = kind === "physical" ? defender.physicalDefense : defender.magicDefense;
    defense = totalDefense(base, clampPercent(pen.percent), Math.max(0, pen.flat));
    multiplier = DEFENSE_CONSTANT / (DEFENSE_CONSTANT + defense);
  }
  const damage = amount * multiplier;
  return {
    kind,
    raw: amount,
    defense,
    multiplier,
    damage,
    hitsToKill: hitsToKill(defender.hp, damage),
    effectiveHp: defense === null ? defender.hp : effectiveHp(defender.hp, defense),
  };
}

/** Passives that change basic attacks are not modelled: our data does not quantify them. */
export function basicAttack(attacker: AttackerStats, defender: DefenderStats): BasicAttackOutcome {
  const normal = hit(attacker.physicalAttack, "physical", attacker, defender);
  const chance = clampPercent(attacker.critChance) / 100;
  const crit = chance > 0 ? hit((attacker.physicalAttack * attacker.critDamage) / 100, "physical", attacker, defender) : null;
  const average = crit ? normal.damage * (1 - chance) + crit.damage * chance : normal.damage;
  return { normal, crit, average };
}

export type DamageCalculatorData = Pick<SimulatorData, "heroes" | "items" | "categories" | "emblems">;

export const isComplete = (h: SimHero) =>
  h.hp !== null && h.physicalAttack !== null && h.physicalDefense !== null && h.magicDefense !== null;

export function damageCatalogFrom(d: DamageCalculatorData): SimCatalog {
  return {
    heroes: new Map(d.heroes.map((h) => [h.slug, h.sim])),
    items: new Map(d.items.map((o) => [o.slug, o])),
    emblems: new Map(d.emblems.map((e) => [e.key, e])),
    talents: new Map(),
  };
}
