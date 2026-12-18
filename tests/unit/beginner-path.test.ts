import { describe, expect, it } from "vitest";
import { easyHeroes, emblemPage, laneKits } from "@/lib/beginner-path";
import { BEGINNER_STEPS, nextStep, readProgress, toggleStep } from "@/lib/beginner-progress";
import { allHeroes } from "@/lib/data";
import { LANES } from "@/lib/draft";
import { rateBySlug } from "@/lib/tier-list";
import type { Hero, Lane } from "@/lib/types";

const hero = (slug: string, lanes: Lane[], difficulty: number | null) =>
  ({ slug, name: slug, lanes, ratings: { offense: null, durability: null, abilityEffects: null, difficulty } }) as unknown as Hero;

describe("easyHeroes", () => {
  it("takes the lowest difficulty first, then the better win rate", () => {
    const heroes = [hero("a", ["Gold"], 4), hero("b", ["Gold"], 1), hero("c", ["Gold"], 2), hero("d", ["Gold"], 2), hero("e", ["Gold"], 9)];
    const rates: Record<string, number> = { c: 49, d: 53 };
    const picks = easyHeroes(heroes, (s) => rates[s] ?? null);
    expect(picks.Gold.map((h) => h.slug)).toEqual(["b", "d", "c"]);
  });

  it("leaves out heroes without a rating and never lists a hero twice", () => {
    const heroes = [hero("flex", ["Gold", "Exp"], 1), hero("x", ["Exp"], null), hero("y", ["Exp"], 3)];
    const picks = easyHeroes(heroes, () => null);
    expect(picks.Gold.map((h) => h.slug)).toEqual(["flex"]);
    expect(picks.Exp.map((h) => h.slug)).toEqual(["y"]);
  });

  it("fills every lane with three distinct heroes from the real data", () => {
    const picks = easyHeroes(allHeroes, (s) => rateBySlug.get(s)?.win ?? null);
    const all = LANES.flatMap((l) => picks[l]);
    for (const lane of LANES) {
      expect(picks[lane]).toHaveLength(3);
      for (const h of picks[lane]) expect(h.lanes).toContain(lane);
    }
    expect(new Set(all.map((h) => h.slug)).size).toBe(all.length);
  });
});

describe("laneKits", () => {
  it("counts the items, spell and emblem of each hero's most played build", () => {
    const build = (items: string[], spell: string, emblem: string) => ({ items, spell, emblem, talents: [], winRate: null, pickRate: null });
    const kits = laneKits({
      a: { Jungle: { all: [build(["Boots", "Blade"], "Retribution", "Assassin"), build(["Other"], "Flicker", "Mage")] } },
      b: { Jungle: { all: [build(["Blade", "Armor"], "Retribution", "Fighter")] } },
      c: { Jungle: { all: [build(["Blade"], "Retribution", "Assassin")] } },
    }, 2);
    expect(kits.Jungle).toEqual({ items: ["Blade", "Armor"], spell: "Retribution", emblem: "Assassin" });
    expect(kits.Gold).toEqual({ items: [], spell: null, emblem: null });
  });

  it("gives every lane real items and a spell", () => {
    const kits = laneKits();
    for (const lane of LANES) {
      expect(kits[lane].items.length).toBeGreaterThan(0);
      expect(kits[lane].spell).not.toBeNull();
    }
    expect(kits.Jungle.spell).toBe("Retribution");
  });

  it("finds an emblem's page by its API name, none for the common emblem", () => {
    expect(emblemPage("Mage")?.slug).toBeTruthy();
    expect(emblemPage("All")).toBeNull();
    expect(emblemPage(null)).toBeNull();
  });
});

describe("beginner progress", () => {
  it("reads only known steps, in path order", () => {
    expect(readProgress('["map","roles","nope"]')).toEqual(["roles", "map"]);
    expect(readProgress("{bad")).toEqual([]);
    expect(readProgress('{"roles":true}')).toEqual([]);
    expect(readProgress(null)).toEqual([]);
  });

  it("ticks and unticks a step, and points at the next one", () => {
    const done = toggleStep(["roles"], "items", true);
    expect(done).toEqual(["roles", "items"]);
    expect(nextStep(done)).toBe("heroes");
    expect(toggleStep(done, "roles", false)).toEqual(["items"]);
    expect(nextStep([...BEGINNER_STEPS])).toBeNull();
  });
});
