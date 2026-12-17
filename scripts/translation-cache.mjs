/**
 * Translation cache (`source|target|text` keys) shared by the data and article scripts. Split on disk by
 * target language to stay under GitHub's size limits; keys stay in insertion order so a run only changes
 * the languages it translated.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";

const DIR = "scripts/translations-data";

/** File of a key: its target language, the part between the first two `|`. */
function fileOf(key) {
  const a = key.indexOf("|");
  const b = a < 0 ? -1 : key.indexOf("|", a + 1);
  const tl = b < 0 ? "" : key.slice(a + 1, b);
  return /^[a-z]{2,3}$/.test(tl) ? tl : "_legacy";
}

/** Every file of the folder, merged into one object (languages in name order). */
export async function loadCache() {
  const cache = {};
  if (!existsSync(DIR)) return cache;
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  for (const f of files) Object.assign(cache, JSON.parse(await readFile(`${DIR}/${f}`, "utf8")));
  return cache;
}

/** Writes the cache back, one file per target language; a language left with no key loses its file. */
export async function saveCache(cache) {
  const groups = new Map();
  for (const [k, v] of Object.entries(cache)) {
    const tl = fileOf(k);
    if (!groups.has(tl)) groups.set(tl, {});
    groups.get(tl)[k] = v;
  }
  await mkdir(DIR, { recursive: true });
  for (const [tl, part] of groups) await writeFile(`${DIR}/${tl}.json`, JSON.stringify(part, null, 0) + "\n");
  for (const f of await readdir(DIR)) {
    if (f.endsWith(".json") && !groups.has(f.slice(0, -5))) await rm(`${DIR}/${f}`);
  }
}
