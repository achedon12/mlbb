/**
 * Draws the puzzles of the daily games ahead of time, into
 * `src/data/daily-games/<id>.json` (`{ "<day>": puzzle }`).
 *
 * - Today's and tomorrow's puzzles are frozen: whatever the sync brings, they
 *   do not change under a player.
 * - Later days are checked against the current data and redrawn when they no
 *   longer hold (an item repriced, a hero moved to another lane).
 * - `HORIZON` days stay ahead, so a sync that fails for weeks leaves no empty
 *   day; days older than `KEPT` are dropped.
 *
 * The file also holds `PRACTICE` puzzles, under `practice-1`, `practice-2`…,
 * redrawn when they no longer hold.
 *
 * A game is a module of `scripts/daily-games/`, exporting:
 *   `load()`                  → the data it draws from (async);
 *   `draw(day, data, recent)` → a puzzle, the same for the same arguments;
 *                               `recent` are the puzzles of the days before;
 *   `check(puzzle, data)`     → null when the puzzle holds, else the reason.
 *
 * `node scripts/daily-games.mjs [id…]`; run by the data sync.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const EPOCH = "2026-12-16";
const HORIZON = 60;
const KEPT = 30;
const RECENT = 30;
const PRACTICE = 60;
const IDS = ["pick-ban", "draft-spy", "exact-gold"];
const DIR = "src/data/daily-games";

const shift = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Pure: the next state of a game's file. */
export function extend(existing, game, data, today, { horizon = HORIZON, kept = KEPT, epoch = EPOCH, practice = PRACTICE } = {}) {
  const first = [epoch, shift(today, -kept)].sort()[1];
  const last = shift([epoch, today].sort()[1], horizon);
  const frozen = shift(today, 1);
  const out = {};
  const redrawn = [];
  for (let day = first; day <= last; day = shift(day, 1)) {
    const had = existing[day];
    const reason = had && day > frozen ? game.check(had, data) : null;
    if (had && !reason) {
      out[day] = had;
      continue;
    }
    // A past day nobody can play any more is not invented.
    if (!had && day < today) continue;
    if (reason) redrawn.push(`${day}: ${reason}`);
    const recent = Object.values(out).slice(-RECENT);
    const puzzle = game.draw(day, data, recent);
    const wrong = game.check(puzzle, data);
    if (wrong) throw new Error(`${day}: drawn puzzle refused: ${wrong}`);
    out[day] = puzzle;
  }
  for (let n = 1; n <= practice; n++) {
    const key = `practice-${n}`;
    const had = existing[key];
    out[key] = had && !game.check(had, data) ? had : game.draw(key, data, []);
    const wrong = game.check(out[key], data);
    if (wrong) throw new Error(`${key}: drawn puzzle refused: ${wrong}`);
  }
  return { puzzles: out, redrawn };
}

if (process.argv[1]?.endsWith("daily-games.mjs")) {
  await mkdir(DIR, { recursive: true });
  const ids = process.argv.slice(2);
  const today = new Date().toISOString().slice(0, 10);
  for (const id of ids.length ? ids : IDS) {
    if (!IDS.includes(id)) throw new Error(`Unknown game: ${id}`);
    const game = await import(`./daily-games/${id}.mjs`);
    const file = `${DIR}/${id}.json`;
    const existing = existsSync(file) ? JSON.parse(await readFile(file, "utf8")) : {};
    const { puzzles, redrawn } = extend(existing, game, await game.load(), today);
    await writeFile(file, `{\n${Object.entries(puzzles).map(([k, p]) => `${JSON.stringify(k)}: ${JSON.stringify(p)}`).join(",\n")}\n}\n`);
    for (const r of redrawn) console.log(`  ${id}: redrawn ${r}`);
    const days = Object.keys(puzzles).filter((k) => !k.startsWith("practice"));
    console.log(`${id}: ${days.length} days, up to ${days.at(-1)}`);
  }
}
