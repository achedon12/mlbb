/**
 * Detects released heroes missing from `heroes.json` so the workflow runs the full sync the same day
 * instead of waiting for the weekly one. Prints them and sets `names=` in $GITHUB_OUTPUT.
 */
import { appendFile, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { ARENA, createArenaClient } from "./arena-client.mjs";
import { slugify } from "./heroes.mjs";
import * as liquipedia from "./liquipedia.mjs";
import { infoboxFields } from "./liquipedia-game.mjs";
import { isReleasedHero, releaseStart, releaseState } from "./release.mjs";

/** Hero names in an answer of the community API's hero list. */
export const listedNames = (answer) => (answer?.data?.records ?? []).map((r) => r?.data?.hero?.data?.name).filter(Boolean);

/** `Map name → text`; empty when Liquipedia does not answer. */
export async function liquipediaReleaseDates(names, client = liquipedia) {
  const dates = new Map();
  if (!names.length) return dates;
  try {
    const pages = await client.contents(names);
    for (const name of names) {
      const date = infoboxFields(pages.get(name)?.text, "Infobox hero")?.releasedate;
      if (date) dates.set(name, date);
    }
  } catch (error) {
    console.warn(`  Liquipedia release dates unavailable (${error.message})`);
  }
  return dates;
}

/** "2026-12-16" written as the catalogue's other dates, "16 December 2026"; anything else as it is. */
const wikiDate = (text) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(releaseStart(text))
    : text;

/** Fills Liquipedia's date for heroes the wiki still marks "TBA". */
export async function fillReleaseDates(heroes, client = liquipedia) {
  const undated = heroes.filter((h) => releaseState(h.release) === "unknown");
  const dates = await liquipediaReleaseDates(undated.map((h) => h.name), client);
  for (const h of undated) {
    const date = dates.get(h.name);
    if (!date || releaseState(date) === "unknown") continue;
    h.release = wikiDate(date);
    h.year = date.match(/\d{4}/)?.[0] ?? h.year;
  }
  return heroes;
}

/** Names the game lists and the catalogue lacks, once released. */
export async function missingHeroes(names, catalogue, client = liquipedia) {
  const known = new Set(catalogue.map((h) => h.slug));
  const heroes = names.map((name) => ({ name, slug: slugify(name), release: null })).filter((h) => !known.has(h.slug));
  await fillReleaseDates(heroes, client);
  const official = new Set(heroes.map((h) => h.slug));
  return heroes.filter((h) => isReleasedHero(h, { official })).map((h) => h.name);
}

async function main() {
  const catalogue = JSON.parse(await readFile("src/data/game/heroes.json", "utf8"));
  const arena = createArenaClient({ userAgent: liquipedia.USER_AGENT, cacheDir: ".cache/arena" });
  const names = listedNames(await arena.json(`${ARENA}/heroes?size=200`));
  // A short answer is an outage, not a game with few heroes.
  if (names.length < 50) {
    console.log("::warning::Hero list unavailable: new heroes not checked today.");
    return;
  }
  const missing = await missingHeroes(names, catalogue);
  console.log(missing.length ? `Released and missing: ${missing.join(", ")}` : `No new hero (${names.length} listed).`);
  if (missing.length && process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `names=${missing.join(", ")}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
