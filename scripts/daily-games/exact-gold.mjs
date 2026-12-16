/**
 * Exact Gold: three items that cost exactly the day's gold, prices hidden. A
 * single trio fits. Prices are kept in the puzzle: a patch does not change
 * them under a player.
 * `{ theme, budget, items: [{ slug, price }], answer: string[3] }`
 */
import { readFile } from "node:fs/promises";
import { weekday } from "./heroes.mjs";
import { randomOf } from "./random.mjs";

const PRICE_MIN = 1800;
/** Items on the counter, Monday to Sunday. */
const COUNT = [7, 8, 8, 8, 9, 9, 10];
/** Monday to Sunday: the whole shop, or one shelf of it. */
const THEMES = ["all", "Attack", "all", "Magic", "all", "Defense", "all"];

/** Finished items still in the shop. */
export async function load() {
  const items = JSON.parse(await readFile("src/data/game/items.json", "utf8"));
  return items
    .filter((o) => !o.removed && o.recipe?.length && o.price >= PRICE_MIN)
    .map((o) => ({ slug: o.slug, price: o.price, category: o.category }));
}

export function trios(items) {
  const out = [];
  for (let a = 0; a < items.length; a++)
    for (let b = a + 1; b < items.length; b++) for (let c = b + 1; c < items.length; c++) out.push([items[a], items[b], items[c]]);
  return out;
}
const sum = (trio) => trio.reduce((n, o) => n + o.price, 0);

export function draw(day, items, recent = []) {
  const random = randomOf(`exact-gold:${day}`);
  const at = day.startsWith("practice") ? random.int(7) : weekday(day);
  const theme = THEMES[at];
  const shelf = theme === "all" ? items : items.filter((o) => o.category.includes(theme));
  const tired = new Set(recent.slice(-3).flatMap((p) => p.answer));
  for (let i = 0; i < 5_000; i++) {
    const counter = random.shuffle(shelf).slice(0, COUNT[at]);
    if (counter.length < COUNT[at]) break;
    const all = trios(counter);
    const fair = all.filter((trio) => !trio.some((o) => tired.has(o.slug)) && all.filter((t) => sum(t) === sum(trio)).length === 1);
    if (!fair.length) continue;
    const answer = random.pick(fair);
    return {
      theme,
      budget: sum(answer),
      items: counter.map(({ slug, price }) => ({ slug, price })),
      answer: answer.map((o) => o.slug),
    };
  }
  throw new Error(`exact-gold: no puzzle for ${day}`);
}

export function check(p, items) {
  const bySlug = new Map(items.map((o) => [o.slug, o]));
  if (new Set(p.items.map((o) => o.slug)).size !== p.items.length) return "an item appears twice";
  const moved = p.items.find((o) => bySlug.get(o.slug)?.price !== o.price);
  if (moved) return `${moved.slug} left the shop or changed price`;
  const fits = trios(p.items).filter((t) => sum(t) === p.budget);
  if (fits.length !== 1) return `${fits.length} trios cost the budget`;
  return fits[0].map((o) => o.slug).sort().join() === [...p.answer].sort().join() ? null : "another trio costs the budget";
}
