/**
 * Draft Spy: three suspects per lane, a few clues, a single team among the
 * 243 that fits them all.
 * `{ lanes, suspects: string[5][3], clues, answer: string[5] }`
 *
 * Clues (`lanes` are positions in the puzzle's lanes):
 *   `{ kind: "count", trait, n }`     exactly n of the five have the trait;
 *   `{ kind: "is", lane, trait }`     that lane's hero has it;
 *   `{ kind: "same", field, lanes }`  both heroes share that field's value;
 *   `{ kind: "before", lanes }`       the first was released an earlier year.
 */
import { fieldOf, loadHeroes, weekday } from "./heroes.mjs";
import { randomOf } from "./random.mjs";

const LANES = ["Exp", "Jungle", "Mid", "Gold", "Roam"];
const SAME = ["region", "resource", "damage", "range", "gender"];
const MIN_CLUES = 4;
const MAX_CLUES = 6;

/** Heroes of a single lane: a suspect never fits two rows. */
export async function load() {
  return (await loadHeroes()).filter((h) => h.lanes.length === 1);
}

const valueOf = (hero, field) => hero.traits.find((t) => fieldOf(t) === field);

export function holds(clue, team) {
  switch (clue.kind) {
    case "count":
      return team.filter((h) => h.traits.includes(clue.trait)).length === clue.n;
    case "is":
      return team[clue.lane].traits.includes(clue.trait);
    case "same": {
      const [a, b] = clue.lanes.map((i) => valueOf(team[i], clue.field));
      return Boolean(a) && a === b;
    }
    case "before":
      return team[clue.lanes[0]].year < team[clue.lanes[1]].year;
    default:
      return false;
  }
}

export function teams(suspects) {
  return suspects.reduce((all, lane) => all.flatMap((team) => lane.map((h) => [...team, h])), [[]]);
}

/** Every clue true of the team and useful among these suspects. */
function truths(team, suspects, direct) {
  const traits = [...new Set(suspects.flat().flatMap((h) => h.traits))].filter((t) => t !== "gender.none").sort();
  const out = traits.map((trait) => ({ kind: "count", trait, n: team.filter((h) => h.traits.includes(trait)).length }));
  for (let a = 0; a < 5; a++) {
    if (direct) for (const trait of team[a].traits) if (trait !== "gender.none") out.push({ kind: "is", lane: a, trait });
    for (let b = 0; b < 5; b++) {
      if (a < b) for (const field of SAME) out.push({ kind: "same", field, lanes: [a, b] });
      if (a !== b) out.push({ kind: "before", lanes: [a, b] });
    }
  }
  return out.filter((c) => holds(c, team));
}

/** What a clue is about: two clues never repeat the same subject. */
const subject = (c) => (c.kind === "before" ? "year" : (c.field ?? fieldOf(c.trait)));

export function draw(day, heroes, recent = []) {
  const random = randomOf(`draft-spy:${day}`);
  const practice = day.startsWith("practice");
  // Monday is the easiest day, Sunday the hardest.
  const level = practice ? random.int(7) : weekday(day);
  const direct = level <= 2 ? 2 : level <= 4 ? 1 : 0;
  const tired = new Set(recent.slice(-5).flatMap((p) => p.answer));
  for (let i = 0; i < 5_000; i++) {
    const suspects = LANES.map((lane) => random.shuffle(heroes.filter((h) => h.lanes[0] === lane && !tired.has(h.slug))).slice(0, 3));
    if (suspects.some((s) => s.length < 3)) continue;
    const team = suspects.map((s) => random.pick(s));
    const candidates = truths(team, suspects, direct > 0);
    let left = teams(suspects);
    const clues = [];
    while (left.length > 1 && clues.length < MAX_CLUES) {
      const open = candidates.filter((c) => {
        if (clues.includes(c)) return false;
        if (c.kind === "is" && clues.filter((x) => x.kind === "is").length >= direct) return false;
        if (c.kind === "before" && clues.some((x) => x.kind === "before")) return false;
        return clues.filter((x) => subject(x) === subject(c)).length < 2;
      });
      // Among a few drawn at random, the one that tells the most: clues that help, not always the same.
      const best = random
        .shuffle(open)
        .slice(0, 10)
        .map((clue) => ({ clue, left: left.filter((t) => holds(clue, t)) }))
        .filter((c) => c.left.length < left.length)
        .sort((a, b) => a.left.length - b.left.length)[0];
      if (!best) break;
      clues.push(best.clue);
      left = best.left;
    }
    if (left.length !== 1) continue;
    // A clue the others make useless only adds reading.
    const all = teams(suspects);
    for (const clue of [...clues]) {
      const others = clues.filter((c) => c !== clue);
      if (others.length >= MIN_CLUES && all.filter((t) => others.every((c) => holds(c, t))).length === 1) clues.splice(clues.indexOf(clue), 1);
    }
    if (clues.length < MIN_CLUES) continue;
    return {
      lanes: LANES,
      suspects: suspects.map((s) => s.map((h) => h.slug)),
      clues: random.shuffle(clues),
      answer: team.map((h) => h.slug),
    };
  }
  throw new Error(`draft-spy: no puzzle for ${day}`);
}

export function check(p, heroes) {
  const bySlug = new Map(heroes.map((h) => [h.slug, h]));
  const suspects = p.suspects.map((s) => s.map((slug) => bySlug.get(slug)));
  if (suspects.length !== 5 || suspects.some((s, i) => s.length !== 3 || s.some((h) => !h || h.lanes[0] !== p.lanes[i]))) return "a suspect changed lane";
  if (new Set(p.suspects.flat()).size !== 15) return "a suspect appears twice";
  if (p.clues.length < MIN_CLUES || p.clues.length > MAX_CLUES) return "wrong number of clues";
  const fits = teams(suspects).filter((t) => p.clues.every((c) => holds(c, t)));
  if (fits.length !== 1) return `${fits.length} teams fit the clues`;
  return fits[0].map((h) => h.slug).join() === p.answer.join() ? null : "the clues point to another team";
}
