import { describe, expect, it } from "vitest";
import {
  COUNTER_ITEMS,
  counterAdvice,
  counterBuildPath,
  counterTraits,
  damageKind,
  damageMix,
  readCounterBuild,
  writeCounterBuild,
  type CounterTraits,
} from "@/lib/counter-build";
import { allHeroes, currentItemsFor, skills } from "@/lib/data";
import type { Role } from "@/lib/types";

const hero = (slug: string, over: Partial<CounterTraits> = {}): CounterTraits => ({
  slug,
  role: "Fighter",
  roles: [(over.role ?? "Fighter") as Role],
  damage: "physical",
  heals: false,
  control: false,
  burst: false,
  durable: false,
  ...over,
});

const ALL = new Set<string>(COUNTER_ITEMS);
const keys = (advice: ReturnType<typeof counterAdvice>) => advice.map((a) => `${a.kind}:${a.key}`);

describe("damageKind", () => {
  it("reads the wiki's damage types, typo included", () => {
    expect(damageKind("Physical")).toBe("physical");
    expect(damageKind("Phyiscal")).toBe("physical");
    expect(damageKind("Magic")).toBe("magic");
    expect(damageKind("Mixed")).toBe("mixed");
    expect(damageKind(null)).toBeNull();
  });
});

describe("counterTraits", () => {
  const sheet = { slug: "x", roles: ["Fighter"] as Role[], specialties: [], damageType: "Physical", ratings: { offense: 5, durability: 5, abilityEffects: 5, difficulty: 5 } };

  it("wants two healing skills, the Regen specialty or a healing support", () => {
    expect(counterTraits(sheet, ["Recovers 100 HP over 2s."]).heals).toBe(false);
    expect(counterTraits(sheet, ["Recovers 100 (+0.5 Total Magic Power) HP.", "Gains 20% Spell Vamp."]).heals).toBe(true);
    expect(counterTraits({ ...sheet, specialties: ["Regen"] }, []).heals).toBe(true);
    expect(counterTraits({ ...sheet, roles: ["Support"] }, ["Heals nearby allies."]).heals).toBe(true);
  });

  it("counts crowd control from the specialty or two controlling skills", () => {
    expect(counterTraits(sheet, ["Stuns the target."]).control).toBe(false);
    expect(counterTraits(sheet, ["Stuns the target.", "Knocks up enemies."]).control).toBe(true);
    expect(counterTraits({ ...sheet, specialties: ["Crowd Control"] }, []).control).toBe(true);
  });

  it("calls tanks and high-durability heroes tanky", () => {
    expect(counterTraits({ ...sheet, roles: ["Tank"] }, []).durable).toBe(true);
    expect(counterTraits({ ...sheet, ratings: { ...sheet.ratings, durability: 8 } }, []).durable).toBe(true);
    expect(counterTraits(sheet, []).durable).toBe(false);
  });

  it("finds well-known healers in the real data", () => {
    const en = skills("en");
    const heals = (slug: string) => {
      const h = allHeroes.find((x) => x.slug === slug)!;
      return counterTraits(h, (en[slug] ?? []).map((s) => s?.description ?? null)).heals;
    };
    expect(heals("estes")).toBe(true);
    expect(heals("rafaela")).toBe(true);
    expect(heals("layla")).toBe(false);
  });
});

describe("damageMix", () => {
  it("counts a mixed-damage hero half on each side, and leaves tanks out", () => {
    expect(damageMix([hero("a"), hero("b", { damage: "magic" }), hero("c", { damage: "mixed" })])).toEqual({ physical: 1.5, magic: 1.5 });
    expect(damageMix([hero("a", { role: "Tank" }), hero("b", { damage: "magic", role: "Tank" })])).toEqual({ physical: 0, magic: 0 });
  });
});

describe("counterAdvice", () => {
  it("says nothing against an empty or harmless lineup", () => {
    expect(counterAdvice(hero("me"), [], ALL)).toEqual([]);
    expect(counterAdvice(hero("me"), [hero("a"), hero("b", { damage: "magic" })], ALL)).toEqual([]);
  });

  it("picks the anti-heal item by the user's damage and role", () => {
    const healers = [hero("a", { heals: true }), hero("b", { heals: true, damage: "magic" })];
    expect(keys(counterAdvice(hero("me"), healers, ALL))).toEqual(["item:sea-halberd"]);
    expect(keys(counterAdvice(hero("me", { damage: "magic", role: "Mage" }), healers, ALL))).toEqual(["item:glowing-wand"]);
    expect(keys(counterAdvice(hero("me", { role: "Tank" }), healers, ALL))).toEqual(["item:dominance-ice"]);
    const advice = counterAdvice(hero("me"), healers, ALL);
    expect(advice[0].reasons).toEqual([{ rule: "heal", heroes: ["a", "b"] }]);
  });

  it("never offers an item taken out of the game", () => {
    const healers = [hero("a", { heals: true }), hero("b", { heals: true })];
    const without = new Set([...ALL].filter((s) => s !== "sea-halberd"));
    expect(keys(counterAdvice(hero("me"), healers, without))).toEqual(["item:dominance-ice"]);
  });

  it("answers a physical lineup with armour and boots, by profile", () => {
    const foes = [hero("a"), hero("b"), hero("c"), hero("d", { damage: "magic" })];
    expect(keys(counterAdvice(hero("me", { role: "Tank" }), foes, ALL))).toEqual(["item:antique-cuirass", "item:warrior-boots"]);
    expect(keys(counterAdvice(hero("me", { role: "Mage", damage: "magic" }), foes, ALL))).toEqual(["item:winter-crown", "item:warrior-boots"]);
    expect(keys(counterAdvice(hero("me", { role: "Marksman" }), foes, ALL))).toEqual(["item:wind-of-nature", "item:warrior-boots"]);
  });

  it("answers a magic lineup, and merges the boots asked by crowd control", () => {
    const foes = ["a", "b", "c"].map((s) => hero(s, { damage: "magic", control: true }));
    const advice = counterAdvice(hero("me", { role: "Marksman" }), foes, ALL);
    expect(keys(advice)).toEqual(["item:valkyrie-s-shield", "item:tough-boots", "spell:purify"]);
    expect(advice[1].reasons.map((r) => r.rule)).toEqual(["magic", "control"]);
  });

  it("keeps one pair of boots, the one against crowd control", () => {
    const foes = ["a", "b", "c"].map((s) => hero(s, { control: true }));
    expect(keys(counterAdvice(hero("me", { role: "Mage", damage: "magic" }), foes, ALL))).toEqual(["item:winter-crown", "item:tough-boots", "spell:purify"]);
  });

  it("offers Purify only to roles the spell suits", () => {
    const foes = ["a", "b", "c"].map((s) => hero(s, { control: true, damage: null }));
    expect(keys(counterAdvice(hero("me", { role: "Tank" }), foes, ALL))).toEqual(["item:tough-boots"]);
    expect(keys(counterAdvice(hero("me"), foes, ALL))).toEqual(["item:tough-boots", "item:brute-force-breastplate", "spell:purify"]);
  });

  it("brings penetration against tanky lineups, never to a tank", () => {
    const foes = [hero("a", { durable: true, damage: null }), hero("b", { durable: true, damage: null })];
    expect(keys(counterAdvice(hero("me", { role: "Marksman" }), foes, ALL))).toEqual(["item:malefic-roar", "item:demon-hunter-sword"]);
    expect(keys(counterAdvice(hero("me", { role: "Mage", damage: "magic" }), foes, ALL))).toEqual(["item:divine-glaive", "item:wishing-lantern"]);
    expect(counterAdvice(hero("me", { role: "Tank" }), foes, ALL)).toEqual([]);
  });

  it("guards a tank's talents against mixed damage and burst", () => {
    const foes = [hero("a", { burst: true }), hero("b", { burst: true }), hero("c", { damage: "magic" }), hero("d", { damage: "magic" })];
    expect(keys(counterAdvice(hero("me", { role: "Tank" }), foes, ALL))).toEqual(["talent:firmness", "talent:tenacity"]);
  });

  it("ignores the user's own hero and anything past five enemies", () => {
    const healers = ["me", "a", "b", "c", "d", "e"].map((s) => hero(s, { damage: null, heals: s !== "a" && s !== "b" && s !== "c" }));
    expect(counterAdvice(hero("me"), healers, ALL)).toEqual([{ kind: "item", key: "sea-halberd", reasons: [{ rule: "heal", heroes: ["d", "e"] }] }]);
  });

  it("only names items the game data knows", () => {
    const known = new Set(currentItemsFor("en").map((i) => i.slug));
    expect(COUNTER_ITEMS.filter((s) => !known.has(s))).toEqual([]);
  });
});

describe("readCounterBuild and writeCounterBuild", () => {
  const known = new Set(["layla", "estes", "tigreal", "franco", "chou", "kagura", "miya"]);

  it("reads the hero and up to five known enemies, never the hero itself", () => {
    expect(readCounterBuild("?hero=layla&vs=estes,ghost,layla,tigreal,estes,franco,chou,kagura,miya", known)).toEqual({
      hero: "layla",
      enemies: ["estes", "tigreal", "franco", "chou", "kagura"],
    });
    expect(readCounterBuild("?hero=ghost", known)).toEqual({ hero: null, enemies: [] });
  });

  it("writes them back and keeps other parameters", () => {
    expect(writeCounterBuild("?utm=x&vs=old", { hero: "layla", enemies: ["estes", "chou"] })).toBe("hero=layla&vs=estes,chou&utm=x");
    expect(writeCounterBuild("", { hero: null, enemies: [] })).toBe("");
  });

  it("builds the tool's address", () => {
    expect(counterBuildPath({ hero: "layla" })).toBe("/tools/counter-build?hero=layla");
    expect(counterBuildPath({ hero: "layla", enemies: ["estes"] })).toBe("/tools/counter-build?hero=layla&vs=estes");
    expect(counterBuildPath({})).toBe("/tools/counter-build");
  });
});
