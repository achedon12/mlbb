/**
 * Events calendar: the StarLight and Collector skins of every month.
 *
 *     node scripts/events.mjs
 *
 * The wiki's skin module dates these two series poorly (a StarLight skin can
 * stay "upcoming" there months after its release) and lags months behind the
 * list pages. The "StarLight" and "Collector Skins" pages, on the other hand,
 * keep one gallery per month, reviewed by the community: "Hanabi - Chic
 * Glamour / September 2025". This script reads them and writes
 * `src/data/game/events.json`, which the site joins to the skin catalogue.
 *
 * Nothing is translated here: hero and skin names stay as in the game. The
 * "Upcoming content" page is not read: it collects leaks, without dates.
 * Neither is the wiki's "Events" page, left as it was in 2022.
 *
 * The only source that dates an event to the day, start and end, is the
 * official patch notes, already synced into `src/data/game/patches.json`:
 * some list their events ("The [Tidal Treasure Hunt] event will be available
 * from 04/30 to 06/28 (Server Time)"). Those lines are read too, under
 * `patchEvents`; many patches have none (since September 2026 the game puts
 * its monthly events in its News tab instead).
 *
 * Two requests only, spaced out; on failure the previous file stays in place.
 */
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const WIKI = "https://mobilelegends.fandom.com";
const UA = "MLBB-sync/1.0 (https://mlbbdex.com; contact via github.com/achedon12)";
const OUTPUT = "src/data/game/events.json";
const HEROES = "src/data/game/heroes.json";
const PATCHES = "src/data/game/patches.json";

/** Pages read, and the section holding the monthly list. */
export const PAGES = {
  starlight: { title: "StarLight", section: "Starlight Member Skins" },
  collector: { title: "Collector Skins", section: "Collector Skins List" },
};

/**
 * A list that loses more than a fifth of its entries between two runs has
 * more likely been broken (vandalism, rewrite) than pruned: the previous one
 * is kept instead.
 */
const TOLERATED_LOSS = 0.8;

const MONTHS = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Comparison key for a hero name: "Yi Sun-Shin" and "Yi Sun-shin" meet. */
export const nameKey = (name) =>
  String(name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

/** Body of a level-2 section (`== Title ==`), subsections included. */
export function level2Section(wikitext, title) {
  const lines = wikitext.split("\n");
  const target = nameKey(title);
  const start = lines.findIndex((l) => /^==[^=]/.test(l) && nameKey(l.replace(/=/g, "")) === target);
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && /^==[^=]/.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

/** "[[Hanabi]]" and "[[Page|Label]]" keep their label; bold and repeated spaces go. */
const plainText = (s) =>
  s
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * One gallery line: file, caption (bold or not), then month and year.
 * Between caption and month the wiki has written `<br>` (until January
 * 2026), a few spaces (since February 2026), and at times `&nbsp;`, a comma
 * or a bracket: any run of them is accepted, none is required. The month is
 * a month name or its abbreviation ("Sept."), so a caption word followed by
 * a year is not taken for one.
 */
const GALLERY_LINE = new RegExp(
  String.raw`^[ \t]*(?:File:|Image:)?([^|\n]+?)[ \t]*\|[ \t]*(?:'''(.+?)'''|([^'\n<|]+?))` +
    String.raw`(?:[ \t,(]|&nbsp;|<br\s*\/?>)*` +
    `\\b(${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|")})` +
    String.raw`\.?,?[ \t]+(\d{4})\b`,
  "gim",
);

/** Hero and skin are split by the first spaced dash: hero names never contain one. */
const HERO_SKIN = /\s[-–—]\s/;

/**
 * Entries of a monthly gallery. A line reads
 * `File:Hero106011-portrait.png|'''Hanabi - Chic Glamour'''<br>September 2025`,
 * or since February 2026 `…|'''Odette - Song of Devotion'''    February 2026`;
 * the portrait number is the skin's id in the wiki module. "No Collector
 * Skin Released" (portrait Hero000) states that no skin came out that month:
 * that is information, kept as such.
 */
export function readGallery(wikitext) {
  const entries = [];
  for (const [, file, bold, plain, monthName, year] of String(wikitext).matchAll(GALLERY_LINE)) {
    const month = MONTHS[monthName.toLowerCase()];
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const id = /^Hero(\d+)-portrait\./i.exec(file.trim())?.[1] ?? null;
    const text = plainText(bold ?? plain);
    const cut = HERO_SKIN.exec(text);
    if (id === "000" || !cut) {
      if (/^no .*released$/i.test(text)) entries.push({ month: key, none: true });
      continue;
    }
    entries.push({
      month: key,
      heroName: text.slice(0, cut.index).trim(),
      skin: text.slice(cut.index + cut[0].length).trim(),
      id,
    });
  }
  return entries;
}

/**
 * GitHub Actions warnings (`::warning::` lines), one per list that has no
 * entry for the current month. The StarLight skin comes out on the 1st, and
 * a month without a Collector skin is written down as such ("No Collector
 * Skin Released"): a silent gap means the page changed its layout and the
 * reader no longer understands it, as when the `<br>` went in February 2026.
 */
export function currentMonthWarnings(lists, now = Date.now()) {
  const month = new Date(now).toISOString().slice(0, 7);
  return Object.entries(lists)
    .filter(([, entries]) => !(entries ?? []).some((e) => e.month === month))
    .map(
      ([key]) =>
        `::warning::${PAGES[key]?.title ?? key}: no skin read for ${month} on the wiki page; check its layout against readGallery in scripts/events.mjs`,
    );
}

/** Entries linked to their hero's slug; an unknown hero keeps its name, without a slug. */
export function attachHeroes(entries, heroes) {
  const byName = new Map(heroes.map((h) => [nameKey(h.name), h.slug]));
  return entries.map((e) => (e.none ? e : { ...e, hero: byName.get(nameKey(e.heroName)) ?? null }));
}

/** Stable order: month ascending, then hero, so that diffs between runs stay readable. */
export const sortEntries = (entries) =>
  [...entries].sort(
    (a, b) => a.month.localeCompare(b.month) || (a.heroName ?? "").localeCompare(b.heroName ?? "", "en"),
  );

// ── Events dated by the patch notes ───────────────────────────────

/** A patch-notes section about events: "V. Events", "VI. Event Adjustment". */
const EVENT_SECTION = /\bevents?\b/i;

/** "from 04/30 to 06/28", "7/13 to 7/16", "09/21 - 11/22": month/day, the year is the patch's. */
const DATE_RANGE = /\b(\d{1,2})\/(\d{1,2})(?:\s+\d{1,2}:\d{2})?\s*(?:-|–|to)\s*(\d{1,2})\/(\d{1,2})\b/i;

/** A capitalised word of an event name: "Grand", "Kagura's", "5vs5", "M5". */
const WORD = String.raw`[A-Z0-9][\w'’&.-]*`;

/**
 * Ways the notes name an event, tried in order: in brackets ("The [Tide
 * Clash 5vs5] event"), as capitalised words before "event" or "mini-game"
 * ("The Grand Adventure event", "participate in the Nostalgia event"), or a
 * pass or vault that "is" or "will be" there ("MSC Pass is here", "The
 * Diamonds Vault will be available"). A line that matches none ("The new
 * Kagura skin will be available") is not taken: no name is made up.
 */
const EVENT_NAMES = [
  /\[([^\]\n]{2,80})\]/,
  new RegExp(String.raw`\b[Tt]he ((?:${WORD}\s+){0,5}?${WORD})\s+(?:events?|mini-game)\b`),
  new RegExp(String.raw`^(?:\d+\.\s*)?(?:The\s+)?((?:${WORD}\s+){0,4}(?:Pass|Vault))\s+(?:is|will)\b`),
];

/**
 * StarLight and Collector skins have their own monthly lists (above): a
 * patch-notes line about them would announce the same thing twice.
 */
const LISTED_ELSEWHERE = /\b(?:starlight|collector)\b/i;

/** Plain text, never HTML: what is left of a tag goes, then entities are decoded, `&amp;` last. */
export function htmlLines(html) {
  let text = String(html ?? "").replace(/<(?:br|\/p|\/li|\/div|\/h\d)\b[^>]*>/gi, "\n");
  for (let before = ""; before !== text; ) {
    before = text;
    text = text.replace(/<[^<>]*>/g, "");
  }
  return text
    .replace(/[<>]/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const iso = (y, m, d) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null;
};

/**
 * Start and end of a "month/day to month/day" range in notes released on
 * `patchDate`. The year is the patch's; a start more than half a year off
 * belongs to the next (or previous) one, and an end before its start to
 * the year after it.
 */
export function rangeDates(patchDate, [m1, d1, m2, d2]) {
  const [py, pm] = patchDate.split("-").map(Number);
  const year = m1 - pm > 6 ? py - 1 : pm - m1 > 6 ? py + 1 : py;
  const start = iso(year, m1, d1);
  const end = iso(m2 < m1 ? year + 1 : year, m2, d2);
  return start && end && end >= start ? { start, end } : null;
}

/** Name of the event a line is about, or null. */
export function eventName(line) {
  for (const re of EVENT_NAMES) {
    const name = re.exec(line)?.[1]?.replace(/\s+/g, " ").trim();
    if (name) return name;
  }
  return null;
}

/**
 * Events a patch's notes date: one per line of an events section that holds
 * both a name and a range. `{ name, start, end, patch, text }`, `text` being
 * the line as the notes wrote it (English).
 */
export function patchEvents(patch) {
  if (!patch?.date || !Array.isArray(patch.sections)) return [];
  const out = [];
  for (const section of patch.sections) {
    if (!EVENT_SECTION.test(section.title ?? "")) continue;
    for (const line of htmlLines(section.html)) {
      if (LISTED_ELSEWHERE.test(line)) continue;
      const range = DATE_RANGE.exec(line);
      const name = range && eventName(line);
      if (!name) continue;
      const dates = rangeDates(patch.date, range.slice(1, 5).map(Number));
      if (!dates) continue;
      out.push({ name, ...dates, patch: patch.version, text: line.slice(0, 300) });
    }
  }
  return out;
}

/** Every patch's dated events, each (name, start) once, in date order. */
export function allPatchEvents(details) {
  const seen = new Set();
  return Object.values(details ?? {})
    .flatMap(patchEvents)
    .filter((e) => {
      const key = `${nameKey(e.name)}|${e.start}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name, "en"));
}

async function api(params) {
  const url = new URL(`${WIKI}/api.php`);
  for (const [k, v] of Object.entries({ ...params, format: "json" })) url.searchParams.set(k, v);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(45000) });
      if (response.ok) return response.json();
      if (response.status === 429) await pause(3000 * attempt);
      else throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (attempt === 3) throw error;
      await pause(1500 * attempt);
    }
  }
  throw new Error("Wiki unreachable.");
}

/** Text and revision of a page: the revision dates the version that was read. */
async function readPage(title) {
  const data = await api({
    action: "query",
    titles: title,
    prop: "revisions",
    rvprop: "content|timestamp|ids",
    rvslots: "main",
    redirects: "1",
  });
  const page = Object.values(data.query.pages)[0];
  const rev = page?.revisions?.[0];
  if (!rev) throw new Error(`Page not found: ${title}`);
  return {
    title: page.title,
    url: `${WIKI}/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    revision: rev.revid,
    modified: rev.timestamp,
    text: rev.slots.main["*"],
  };
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
}

async function main() {
  const heroes = await readJson(HEROES);
  if (!Array.isArray(heroes)) throw new Error(`${HEROES} unreadable: run the sync first.`);
  const previous = await readJson(OUTPUT);

  const output = { updated: new Date().toISOString().slice(0, 10), sources: {} };
  for (const [key, { title, section }] of Object.entries(PAGES)) {
    const page = await readPage(title);
    const body = level2Section(page.text, section);
    if (!body) throw new Error(`Section "${section}" missing from ${title}`);
    const entries = sortEntries(attachHeroes(readGallery(body), heroes));
    const before = previous?.[key] ?? [];
    const keep = before.length > 0 && entries.length < before.length * TOLERATED_LOSS;
    if (keep) {
      console.warn(`  ${title}: ${entries.length} entries against ${before.length} — previous list kept`);
      output[key] = before;
      output.sources[key] = previous.sources[key];
    } else {
      output[key] = entries;
      output.sources[key] = { title: page.title, url: page.url, revision: page.revision, modified: page.modified };
    }
    for (const line of currentMonthWarnings({ [key]: output[key] })) console.log(line);
    const orphans = output[key].filter((e) => !e.none && !e.hero);
    console.log(`  ${title}: ${output[key].length} entries, up to ${output[key].at(-1)?.month ?? "—"}`);
    for (const o of orphans) console.warn(`    unknown hero: ${o.heroName} (${o.skin}, ${o.month})`);
    await pause(1000);
  }

  const patches = await readJson(PATCHES);
  output.patchEvents = patches?.details ? allPatchEvents(patches.details) : (previous?.patchEvents ?? []);
  console.log(`  Patch notes: ${output.patchEvents.length} dated events, up to ${output.patchEvents.at(-1)?.start ?? "—"}`);

  await writeFile(OUTPUT, `${JSON.stringify(output, null, 2)}\n`);
  console.log(`Written: ${OUTPUT}`);
}

// Imported by the tests for its pure functions: run nothing in that case.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await main();
  } catch (error) {
    console.error(`Events not updated: ${error.message}`);
    process.exitCode = 1;
  }
}
