import { removeTags } from "./tags.mjs";

/**
 * Full-size illustrations from a hero page. Section titles, notes, stacked galleries, missing "File:"
 * prefixes and caption markup all vary between pages.
 */
export function extractIllustrations(wikitext) {
  const output = [];
  const seen = new Set();

  for (const section of sections(wikitext, /(?:splash arts?|artworks?)/)) {
    for (const gallery of section.matchAll(/<gallery[^>]*>([\s\S]*?)<\/gallery>/gi)) {
      for (const row of gallery[1].matchAll(/^[ \t]*(?:File:|Image:)?([^|\n]+?\.(?:jpg|png))[ \t]*\|(.*)$/gim)) {
        const file = row[1].trim();
        const skin = cleanLegend(row[2]);
        if (!skin || seen.has(file)) continue;
        seen.add(file);
        output.push({ file, skin });
      }
    }
  }
  return output;
}

/** A section runs up to the next heading of the same or higher level. */
function sections(wikitext, title) {
  const bodies = [];
  const heading = new RegExp(`^(=+)\\s*${title.source}\\s*=+[ \\t]*$`, "gim");
  for (const match of wikitext.matchAll(heading)) {
    const level = match[1].length;
    const run = wikitext.slice(match.index + match[0].length);
    const end = run.search(new RegExp(`^={1,${level}}[^=]`, "m"));
    bodies.push(end === -1 ? run : run.slice(0, end));
  }
  return bodies;
}

/**
 * Skins from the "Avatar icons" gallery (`Hero1284-icon.png|Tideborn Sailor`), the same id as the skin
 * module. The module stopped following the game, so this is how newer skins get their id. Colour
 * variants are left out.
 */
export function extractAvatarIcons(wikitext) {
  const output = [];
  const seen = new Set();
  for (const section of sections(wikitext, /avatar icons?/)) {
    for (const gallery of section.matchAll(/<gallery[^>]*>([\s\S]*?)<\/gallery>/gi)) {
      for (const row of gallery[1].matchAll(/^[ \t]*(?:File:|Image:)?(Hero(\d+)-icon[^|\n]*\.png)[ \t]*\|(.*)$/gim)) {
        const id = row[2];
        const name = cleanLegend(row[3]);
        if (!name || seen.has(id)) continue;
        seen.add(id);
        output.push({ id, name, file: row[1].trim() });
      }
    }
  }
  return output;
}

/**
 * Markers of a file that is not the live artwork (unreleased revamp, test/beta/leak, teaser, draft, fan
 * work, concept, pre-revamp original). Checked against the skin catalogue for false positives.
 */
const PROVISIONAL =
  /\b(unreleased|upcoming|leak(?:ed|s)?|advanced?[ -]server|test[ -]server|beta|pre-?release|sneak[ -]?peeks?|teasers?|drafts?|prototypes?|work in progress|fan[ -]?art|fan[ -]?made|concept|wip)\b|\(original\)|\(old\)|\bpre-revamp\b/i;

export function isProvisionalFile({ name = "", description = "", comment = "", categories = [] } = {}) {
  return [name, description, comment, ...categories].some((text) => PROVISIONAL.test(String(text ?? "")));
}

/**
 * Live files a provisional one stands next to: the same name without its marker, in every spelling the
 * wiki uses ("Thamuz (Lord Lava; unreleased revamp).jpg" → "Thamuz (Lord Lava).jpg").
 */
export function fallbackFileNames(file) {
  const ext = file.match(/\.(jpg|png)$/i)?.[0] ?? "";
  const stem = file.slice(0, file.length - ext.length);
  const without = stem
    // "(Lord Lava; unreleased revamp)": the qualifier after the semicolon.
    .replace(/;[^;()]*\b(?:unreleased|upcoming|leak|advance|revamp|beta|teaser|draft)\b[^;()]*/i, "")
    // "(Original)", "(unreleased revamp)": a bracket holding only the marker.
    .replace(/\(\s*[^()]*\b(?:unreleased|upcoming|leak|advance|original|old|revamp|beta|teaser|draft)\b[^()]*\)/i, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!without || without === stem) return [];
  const names = new Set([`${without}${ext}`]);
  // "Masha Rogue Talon" → "Masha (Rogue Talon)": hero name, then the skin in brackets.
  const words = without.split(" ");
  if (!without.includes("(") && words.length > 1) names.add(`${words[0]} (${words.slice(1).join(" ")})${ext}`);
  return [...names];
}

/**
 * Markers of an altered copy rather than the published artwork: beta/unfinished, edits (PicSay), crops,
 * upscales, older dated versions, screenshots, watermarks, wallpapers, fan edits. Full-size only.
 */
const ALTERED =
  /\b(?:beta|unfinished|edit(?:ed)?|crop(?:ped)?|upscaled?|retouched|resized|stretched|watermark(?:ed)?|screen(?:shot|cap)s?|wallpapers?|fan[ -]?edit)\b|picsay|[(;]\s*\d{4}\s*[-–]\s*\d{4}\s*\)/i;

/** Official artworks are 1280-4000 px wide; narrower ones are crops of screenshots or social posts. */
export const ARTWORK_MIN_WIDTH = 960;
/** Splash arts are drawn 16:9 (1.78), a few 16:10 or a little wider: anything else is a crop or a poster. */
const ARTWORK_RATIO = [1.5, 2.1];

/** Why a full-size artwork is not the published one, or null. Unknown dimensions are not held against it. */
export function alteredArtwork({ name = "", description = "", comment = "", categories = [], width, height } = {}) {
  if ([name, description, comment, ...categories].some((text) => ALTERED.test(String(text ?? "")))) return "altered";
  if (width && height) {
    const ratio = width / height;
    if (width < ARTWORK_MIN_WIDTH || ratio < ARTWORK_RATIO[0] || ratio > ARTWORK_RATIO[1]) return "low-resolution";
  }
  return null;
}

/** Longest hero name the file starts with ("Selena (Gemini - Shadow).jpg" → "Selena"). */
export function heroOfFile(file, names) {
  const stem = file.replace(/^File:/i, "").toLowerCase();
  let found = null;
  for (const name of names) {
    const n = name.toLowerCase();
    const next = stem.charAt(n.length);
    if (stem.startsWith(n) && (next === "" || next === " " || next === "(") && (!found || n.length > found.length)) found = name;
  }
  return found;
}

/**
 * Usual artwork file name, "Karina (Gemini - Halo).jpg", tried when the gallery points to an altered,
 * foreign or missing file.
 */
export function usualFileName(hero, skin) {
  return `${hero} (${skin}).jpg`;
}

/**
 * Gallery rows in try order: the first existing file neither provisional nor altered wins. Provisional
 * or altered rows give way to their live files and the usual name; a row showing another hero's artwork
 * tries the hero's own file first but is kept for shared artworks (Freya/Zilong "Christmas Carnival").
 */
export function candidateRows(rows, hero, heroes) {
  return rows.flatMap(({ file, skin }) => {
    const usual = usualFileName(hero, skin);
    const own = usual === file ? [] : [{ file: usual, skin, fallback: true }];
    if (isProvisionalFile({ name: file }) || alteredArtwork({ name: file })) {
      return [...fallbackFileNames(file).map((f) => ({ file: f, skin, fallback: true })), ...own].filter(
        (r, i, all) => all.findIndex((o) => o.file === r.file) === i,
      );
    }
    const of = heroOfFile(file, heroes);
    if (of && of !== hero) return [...own, { file, skin }];
    return [{ file, skin }, ...own];
  });
}

/**
 * Hand-checked artworks kept off the site: the rules catch them at the next sync, but an older catalogue
 * may still hold them.
 */
export const WITHHELD_ARTWORKS = [
  {
    hero: "karina",
    file: "File:Selena (Gemini - Shadow).jpg",
    reason: "Selena's artwork under Karina's Gemini - Halo; Karina's own is File:Karina (Gemini - Halo).jpg",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Karina_(Gemini_-_Halo).jpg",
  },
  {
    hero: "alucard",
    file: "File:Miya (Sweet Fantasy).jpg",
    reason: "Miya's artwork under Alucard's Romantic Fantasy; Alucard's own is File:Alucard (Romantic Fantasy).jpg",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Alucard_(Romantic_Fantasy).jpg",
  },
  {
    hero: "akai",
    file: "File:Akai (Street Enforcer).jpg",
    reason: "696 x 392 crop",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Akai_(Street_Enforcer).jpg",
  },
  {
    hero: "baxia",
    file: "File:Baxia (Black Tortoise).jpg",
    reason: "800 x 449 crop",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Baxia_(Black_Tortoise).jpg",
  },
  {
    hero: "bruno",
    file: "File:Bruno (Street Football).jpg",
    reason: "768 x 432 crop",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Bruno_(Street_Football).jpg",
  },
  {
    hero: "clint",
    file: "File:Clint (Summer Blast).jpg",
    reason: "739 x 415 crop",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Clint_(Summer_Blast).jpg",
  },
  {
    hero: "fanny",
    file: "File:Fanny (Summer Rescue).jpg",
    reason: "739 x 415 crop",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Fanny_(Summer_Rescue).jpg",
  },
  {
    hero: "miya",
    file: "File:Miya (Captain Thorns).jpg",
    reason: "554 x 334 crop, not 16:9",
    evidence: "https://mobile-legends.fandom.com/wiki/File:Miya_(Captain_Thorns).jpg",
  },
];

const withheld = new Set(WITHHELD_ARTWORKS.map((w) => `${w.hero}:${w.file.replace(/^File:/i, "")}`));

/** Whether the artwork of `hero` made from wiki file `file` is on the hand-checked list. */
export function isWithheldArtwork(hero, file) {
  return withheld.has(`${hero}:${String(file).replace(/^File:/i, "")}`);
}

function cleanLegend(raw) {
  const wiki = raw
    .split("|")
    .filter((s) => !/^\s*(link|alt|class)\s*=/i.test(s))
    .join("|")
    .replace(/<br\s*\/?>[\s\S]*$/i, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/'{2,}/g, "");
  return removeTags(wiki).replace(/\s+/g, " ").trim();
}

/** Caption and module disagree on case and punctuation ("Vessel Of Deceit"). */
export function normalizeNameSkin(name) {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * One id per skin across heroes. A copied module entry can keep its model's `id` (P.ACE Cici said 1255,
 * Zhuxin's id), which made the collection calculator tick both: on a cross-hero clash, the entry whose key
 * differs from its `id` takes its key. Colour variants share their base id on purpose.
 */
export function distinctSkinIds(entries) {
  const heroesById = new Map();
  for (const e of entries) heroesById.set(e.id, (heroesById.get(e.id) ?? new Set()).add(e.hero));
  const ids = new Set(entries.map((e) => e.id));
  const rewritten = [];
  const result = entries.map((e) => {
    if (heroesById.get(e.id).size < 2 || e.key === e.id || ids.has(e.key)) return e.id;
    rewritten.push(e);
    ids.add(e.key);
    return e.key;
  });
  return { ids: result, rewritten };
}
