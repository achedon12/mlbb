import { battleSpells } from "@/data/emblems";
import type { GeneratedHero, Role } from "./types";

/**
 * Build adjustments against an enemy lineup. Deterministic rules on the synced hero sheets (damage type, roles,
 * specialties, durability) and the English skill texts; each piece of advice names the enemies behind it.
 */

export type DamageKind = "physical" | "magic" | "mixed";

/** What the rules read of a hero; computed on the server, sent to the tool. */
export interface CounterTraits {
  slug: string;
  role: Role | null;
  roles: Role[];
  damage: DamageKind | null;
  heals: boolean;
  control: boolean;
  burst: boolean;
  durable: boolean;
}

const HEAL =
  /\bheal(?:s|ing|ed)?\b|\b(?:restor|recover|regenerat|convert)\w*\s(?:[^.]|\.\d){0,80}?\bHP\b|\b(?:Spell Vamp|Lifesteal)\b/i;
const HARD_CONTROL =
  /\b(?:stun\w*|airborne|knock\w*\s(?:up|back|airborne)|suppress\w*|taunt\w*|immobiliz\w*|petrif\w*|frozen|freez\w*|sleep\w*|silenc\w*)\b/i;
/** The game's durability rating, out of 10, from which a non-tank counts as tanky. */
export const DURABLE_RATING = 8;

export function damageKind(type: string | null): DamageKind | null {
  if (!type) return null;
  // The wiki once spelled it "Phyiscal".
  if (/^ph/i.test(type)) return "physical";
  if (/^mag/i.test(type)) return "magic";
  if (/^mix/i.test(type)) return "mixed";
  return null;
}

/** One skill mentioning a heal is not enough: passives often restore a little HP. */
export function counterTraits(
  hero: Pick<GeneratedHero, "slug" | "roles" | "specialties" | "damageType" | "ratings">,
  skillTexts: (string | null)[],
): CounterTraits {
  const texts = skillTexts.filter((s): s is string => !!s);
  const healing = texts.filter((s) => HEAL.test(s)).length;
  const controlling = texts.filter((s) => HARD_CONTROL.test(s)).length;
  const role = hero.roles[0] ?? null;
  return {
    slug: hero.slug,
    role,
    roles: hero.roles,
    damage: damageKind(hero.damageType),
    heals: hero.specialties.includes("Regen") || healing >= 2 || (role === "Support" && healing >= 1),
    control: hero.specialties.some((s) => s === "Crowd Control" || s === "Control") || controlling >= 2,
    burst: role === "Assassin" || hero.specialties.includes("Burst"),
    durable: hero.roles.includes("Tank") || (hero.ratings.durability ?? 0) >= DURABLE_RATING,
  };
}

export type Rule = "heal" | "physical" | "magic" | "mixed" | "basicAttack" | "control" | "tanky" | "burst";

/** Enemies needed before a rule speaks. */
export const THRESHOLDS: Record<Rule, number> = {
  heal: 2,
  physical: 3,
  magic: 3,
  mixed: 2,
  basicAttack: 2,
  control: 3,
  tanky: 2,
  burst: 2,
};

export interface Reason {
  rule: Rule;
  /** Enemy slugs that set the rule off. */
  heroes: string[];
}

export interface Advice {
  kind: "item" | "spell" | "talent";
  key: string;
  reasons: Reason[];
}

/** Every item the rules can name, for the page to send their names and pictures. */
export const COUNTER_ITEMS = [
  "dominance-ice",
  "sea-halberd",
  "glowing-wand",
  "antique-cuirass",
  "wind-of-nature",
  "winter-crown",
  "warrior-boots",
  "radiant-armor",
  "valkyrie-s-shield",
  "tough-boots",
  "blade-armor",
  "brute-force-breastplate",
  "malefic-roar",
  "demon-hunter-sword",
  "divine-glaive",
  "wishing-lantern",
] as const;

export const COUNTER_SPELLS = ["purify", "aegis"] as const;
export const COUNTER_TALENTS = ["firmness", "tenacity"] as const;

type Profile = "tank" | "fighter" | "squishy";

const profileOf = (me: CounterTraits): Profile =>
  me.role === "Tank" ? "tank" : me.role === "Fighter" ? "fighter" : "squishy";

const spellFits = (spell: string, role: Role | null) =>
  role !== null && (battleSpells.find((s) => s.key === spell)?.roles.includes(role) ?? false);

/** A tank's damage is not what kills: only the other heroes count towards the damage mix. */
const dealsDamage = (e: CounterTraits) => e.role !== "Tank";

/** Weighted damage counts: a mixed-damage hero counts half on each side. */
export function damageMix(enemies: CounterTraits[]): { physical: number; magic: number } {
  let physical = 0;
  let magic = 0;
  for (const e of enemies.filter(dealsDamage)) {
    if (e.damage === "physical") physical += 1;
    else if (e.damage === "magic") magic += 1;
    else if (e.damage === "mixed") {
      physical += 0.5;
      magic += 0.5;
    }
  }
  return { physical, magic };
}

/**
 * Advice in rule order, one entry per item, spell or talent; an entry several rules agree on lists every
 * reason. `available` holds the items still in the game: a removed item is never offered.
 */
export function counterAdvice(me: CounterTraits, enemies: CounterTraits[], available: ReadonlySet<string>): Advice[] {
  const foes = enemies.filter((e) => e.slug !== me.slug).slice(0, 5);
  const profile = profileOf(me);
  const advice: Advice[] = [];
  const add = (kind: Advice["kind"], key: string | null, reason: Reason) => {
    if (!key || (kind === "item" && !available.has(key))) return;
    const found = advice.find((a) => a.kind === kind && a.key === key);
    if (found) found.reasons.push(reason);
    else advice.push({ kind, key, reasons: [reason] });
  };
  const firstAvailable = (...keys: (string | null)[]) => keys.find((k) => k && available.has(k)) ?? null;
  const slugs = (list: CounterTraits[]) => list.map((e) => e.slug);

  const healers = foes.filter((e) => e.heals);
  if (healers.length >= THRESHOLDS.heal) {
    const own = me.damage === "physical" ? "sea-halberd" : me.damage === "magic" ? "glowing-wand" : null;
    add("item", firstAvailable(profile === "tank" ? "dominance-ice" : own, "dominance-ice"), { rule: "heal", heroes: slugs(healers) });
  }

  const { physical, magic } = damageMix(foes);
  const physicalFoes = foes.filter((e) => dealsDamage(e) && (e.damage === "physical" || e.damage === "mixed"));
  const magicFoes = foes.filter((e) => dealsDamage(e) && (e.damage === "magic" || e.damage === "mixed"));
  if (physical >= THRESHOLDS.physical && physical > magic) {
    const reason: Reason = { rule: "physical", heroes: slugs(physicalFoes) };
    const armour =
      profile === "squishy" ? (me.damage === "physical" && me.role === "Marksman" ? "wind-of-nature" : "winter-crown") : "antique-cuirass";
    add("item", firstAvailable(armour, "antique-cuirass"), reason);
    add("item", "warrior-boots", reason);
  }
  if (magic >= THRESHOLDS.magic && magic > physical) {
    const reason: Reason = { rule: "magic", heroes: slugs(magicFoes) };
    add("item", firstAvailable(profile === "squishy" ? "valkyrie-s-shield" : "radiant-armor", "radiant-armor"), reason);
    add("item", "tough-boots", reason);
  }
  if (profile === "tank" && physical >= THRESHOLDS.mixed && magic >= THRESHOLDS.mixed) {
    add("talent", "firmness", { rule: "mixed", heroes: slugs(foes.filter((e) => dealsDamage(e) && e.damage !== null)) });
  }

  const shooters = foes.filter((e) => e.role === "Marksman");
  if (shooters.length >= THRESHOLDS.basicAttack) {
    const reason: Reason = { rule: "basicAttack", heroes: slugs(shooters) };
    if (profile !== "squishy") add("item", "blade-armor", reason);
    else if (me.damage === "physical") add("item", "wind-of-nature", reason);
  }

  const controllers = foes.filter((e) => e.control);
  if (controllers.length >= THRESHOLDS.control) {
    const reason: Reason = { rule: "control", heroes: slugs(controllers) };
    add("item", "tough-boots", reason);
    if (profile === "fighter") add("item", "brute-force-breastplate", reason);
    if (spellFits("purify", me.role)) add("spell", "purify", reason);
  }

  const tanky = foes.filter((e) => e.durable);
  if (tanky.length >= THRESHOLDS.tanky && profile !== "tank") {
    const reason: Reason = { rule: "tanky", heroes: slugs(tanky) };
    if (me.damage === "physical") {
      add("item", "malefic-roar", reason);
      if (me.role === "Marksman") add("item", "demon-hunter-sword", reason);
    } else if (me.damage === "magic") {
      add("item", "divine-glaive", reason);
      if (me.role === "Mage") add("item", "wishing-lantern", reason);
    }
  }

  const divers = foes.filter((e) => e.burst);
  if (divers.length >= THRESHOLDS.burst) {
    const reason: Reason = { rule: "burst", heroes: slugs(divers) };
    if (profile === "tank") add("talent", "tenacity", reason);
    else if (profile === "squishy") add("item", "winter-crown", reason);
    if (spellFits("aegis", me.role) && me.role === "Support") add("spell", "aegis", reason);
  }

  // One pair of boots: crowd control decides when both are asked for.
  return advice.some((a) => a.key === "tough-boots") ? advice.filter((a) => a.key !== "warrior-boots") : advice;
}

export const ENEMIES_MAX = 5;

export interface CounterSettings {
  hero: string | null;
  enemies: string[];
}

/** `?hero=<slug>&vs=<slug>,<slug>`: unknown slugs and the user's own hero are dropped. */
export function readCounterBuild(search: string, known: ReadonlySet<string>): CounterSettings {
  const params = new URLSearchParams(search);
  const hero = params.get("hero");
  const mine = hero && known.has(hero) ? hero : null;
  const enemies = [
    ...new Set(
      (params.get("vs") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => known.has(s) && s !== mine),
    ),
  ].slice(0, ENEMIES_MAX);
  return { hero: mine, enemies };
}

/** Other parameters kept; slugs carry no reserved character, so the comma stays readable. */
export function writeCounterBuild(search: string, { hero, enemies }: CounterSettings): string {
  const params = new URLSearchParams(search);
  params.delete("hero");
  params.delete("vs");
  return [hero ? `hero=${hero}` : "", enemies.length ? `vs=${enemies.join(",")}` : "", params.toString()]
    .filter(Boolean)
    .join("&");
}

/** Address of the tool, filled in: the hero pages and the draft link here. */
export function counterBuildPath(settings: Partial<CounterSettings>): string {
  const suffix = writeCounterBuild("", { hero: settings.hero ?? null, enemies: settings.enemies ?? [] });
  return `/tools/counter-build${suffix ? `?${suffix}` : ""}`;
}
