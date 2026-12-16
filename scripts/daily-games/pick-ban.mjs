/**
 * Pick & Ban: three lanes by three criteria, nine different heroes, five
 * banned. A puzzle keeps the accepted heroes of each cell, so what is right
 * does not move with the data while the day is played:
 * `{ lanes, criteria, bans, answers: string[9][], solution: string[9] }`.
 */
import { fieldOf, loadHeroes, weekday } from "./heroes.mjs";
import { randomOf } from "./random.mjs";

const LANES = ["Exp", "Jungle", "Mid", "Gold", "Roam"];
const BANS = 5;
/** Fewest accepted heroes in a cell once the bans are out; more on the two easy days. */
const FEWEST = 3;
const FEWEST_EASY = 5;
const EASY_DAYS = [0, 3];

export const load = loadHeroes;

export function accepts(criterion, hero) {
  const [field, key] = criterion.split(".");
  if (field === "since") return hero.year >= Number(key);
  if (field === "until") return hero.year <= Number(key);
  return hero.traits.includes(criterion);
}

function cells(lanes, criteria, heroes, bans = []) {
  return lanes.flatMap((lane) =>
    criteria.map((c) => heroes.filter((h) => h.lanes.includes(lane) && accepts(c, h) && !bans.includes(h.slug)).map((h) => h.slug)),
  );
}

/** One different hero per cell, or null: augmenting paths, in the order of the lists. */
export function match(answers) {
  const cellOf = new Map();
  const place = (cell, seen) => {
    for (const slug of answers[cell]) {
      if (seen.has(slug)) continue;
      seen.add(slug);
      if (!cellOf.has(slug) || place(cellOf.get(slug), seen)) {
        cellOf.set(slug, cell);
        return true;
      }
    }
    return false;
  };
  for (let i = 0; i < answers.length; i++) if (!place(i, new Set())) return null;
  const out = [];
  for (const [slug, cell] of cellOf) out[cell] = slug;
  return out;
}

function criteriaOf(heroes) {
  const traits = [...new Set(heroes.flatMap((h) => h.traits))].filter((t) => t !== "gender.none").sort();
  const years = [2018, 2019, 2020, 2021].map((y) => `since.${y}`);
  return [...traits, ...years, "until.2016", "until.2017", "until.2018"];
}
/** "2018 or later" and "2017 or earlier" are the same column: the release year. */
const columnOf = (c) => (/^(since|until)\./.test(c) ? "year" : fieldOf(c));
/** At least one criterion that the portrait alone does not give away. */
const KNOWLEDGE = ["region", "year", "resource"];

export function draw(day, heroes, recent = []) {
  const random = randomOf(`pick-ban:${day}`);
  const easy = !day.startsWith("practice") && EASY_DAYS.includes(weekday(day));
  const fewest = easy ? FEWEST_EASY : FEWEST;
  const all = criteriaOf(heroes);
  const columns = [...new Set(all.map(columnOf))];
  const played = new Set(recent.slice(-14).map((p) => [...p.criteria].sort().join()));
  const yesterday = new Set(recent.at(-1)?.criteria ?? []);
  for (let i = 0; i < 20_000; i++) {
    const lanes = LANES.filter((l) => random.shuffle(LANES).indexOf(l) < 3);
    if (lanes.length !== 3) continue;
    const chosen = random.shuffle(columns).slice(0, 3);
    if (!chosen.some((c) => KNOWLEDGE.includes(c))) continue;
    const criteria = chosen.map((column) => random.pick(all.filter((c) => columnOf(c) === column)));
    if (criteria.some((c) => yesterday.has(c)) || played.has([...criteria].sort().join())) continue;
    const before = cells(lanes, criteria, heroes);
    if (before.some((c) => c.length < fewest)) continue;
    // A grid with only wide cells is no puzzle, except on the easy days.
    if (!easy && Math.min(...before.map((c) => c.length)) > 7) continue;
    // Bans hurt: heroes that fit several cells, as long as every cell keeps its answers.
    const bans = [];
    const useful = random.shuffle([...new Set(before.flat())]).filter((s) => before.filter((c) => c.includes(s)).length >= 2);
    for (const slug of useful) {
      if (bans.length === BANS) break;
      if (cells(lanes, criteria, heroes, [...bans, slug]).every((c) => c.length >= fewest)) bans.push(slug);
    }
    if (bans.length < BANS) continue;
    const answers = cells(lanes, criteria, heroes, bans);
    const solution = match(answers.map((c) => random.shuffle(c)));
    if (solution) return { lanes, criteria, bans, answers, solution };
  }
  throw new Error(`pick-ban: no grid for ${day}`);
}

export function check(p, heroes) {
  if (p.bans.length !== BANS || new Set(p.bans).size !== BANS) return "five different bans expected";
  const now = cells(p.lanes, p.criteria, heroes, p.bans);
  if (JSON.stringify(now) !== JSON.stringify(p.answers)) return "the accepted heroes changed";
  if (now.some((c) => c.length < FEWEST)) return "a cell has too few answers";
  if (new Set(p.solution).size !== 9 || p.solution.some((s, i) => !now[i].includes(s))) return "the solution does not hold";
  return null;
}
