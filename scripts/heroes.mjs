/** Hero catalogue normalization, apart from `sync.mjs` (which runs on import) so it can be tested. */

import { plainValue } from "./wikitext.mjs";

/** Wiki lane names mapped to the site's lane tokens. */
const LANES = {
  "Gold Lane": "Gold",
  "EXP Lane": "Exp",
  "Mid Lane": "Mid",
  Jungle: "Jungle",
  Roaming: "Roam",
};

/**
 * Lane ids of Moonton's hero sheets mapped to the site's lane tokens; titles stand in when an id is missing.
 */
const OFFICIAL_LANE_IDS = { 1: "Exp", 2: "Mid", 3: "Roam", 4: "Jungle", 5: "Gold" };
const OFFICIAL_LANE_TITLES = { "exp lane": "Exp", "mid lane": "Mid", roam: "Roam", roaming: "Roam", jungle: "Jungle", jungling: "Jungle", "gold lane": "Gold" };

/** Lanes in the game's order (the first is the main lane); null when the sheet gives none. */
export function officialLanes(sheet) {
  const lanes = [];
  for (const r of Array.isArray(sheet?.roadsort) ? sheet.roadsort : []) {
    const d = r?.data;
    const lane = OFFICIAL_LANE_IDS[String(d?.road_sort_id ?? "").trim()] ?? OFFICIAL_LANE_TITLES[String(d?.road_sort_title ?? "").trim().toLowerCase()];
    if (lane && !lanes.includes(lane)) lanes.push(lane);
  }
  return lanes.length ? lanes : null;
}

/**
 * Sets lanes from the official sheets in place; the hand-typed wiki lanes only stand in when the API did
 * not answer. Returns the heroes whose wiki lanes differed, for the sync log.
 */
export function withOfficialLanes(heroes, official) {
  const changed = [];
  for (const h of heroes) {
    const lanes = official?.[h.slug];
    if (!Array.isArray(lanes) || !lanes.length) continue;
    if (lanes.join("/") !== (h.lanes ?? []).join("/")) changed.push({ name: h.name, wiki: h.lanes ?? [], official: lanes });
    h.lanes = [...lanes];
  }
  return changed;
}

/** A stable URL identifier, insensitive to accents and punctuation. */
export function slugify(name) {
  return String(name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    // Apostrophes and dots separate words: "Chang'e" becomes "chang-e" and
    // "X.Borg" becomes "x-borg", rather than gluing the pieces into one
    // unreadable block.
    .replace(/['’.]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The wiki leaves fields set to `<name>` in its templates: that is not a value. */
export const empty = (v) => !v || String(v).startsWith("<") || String(v).trim() === "";
export const clean = (v) => (empty(v) ? null : String(v).trim());
const list = (...v) => v.map(clean).filter(Boolean);

export function count(v) {
  if (empty(v)) return null;
  const n = Number(String(v).replace(",", "."));
  // `|| null` is tempting, but it would turn a legitimate zero into a missing
  // value: in JavaScript, 0 is falsy.
  return Number.isFinite(n) ? n : null;
}

function extractYear(date) {
  const found = String(date ?? "").match(/\b(20\d{2})\b/);
  return found ? found[1] : null;
}

function normalizeStats(stats) {
  const keep = [
    "hp1", "hp15", "hp_regen1", "mana1", "mana15",
    "physical_atk1", "physical_atk15", "physical_def1", "physical_def15",
    "magic_def1", "magic_def15", "movement_spd", "basic_atk_range",
  ];
  const output = {};
  for (const key of keep) if (!empty(stats[key])) output[key] = String(stats[key]);
  return Object.keys(output).length ? output : null;
}

/**
 * Rage heroes link `Resource#Rage/Indicator|None`: the label "None" hides the section name, so the section wins.
 */
export function resourceOf(value) {
  const raw = clean(value);
  if (!raw) return null;
  const section = raw.match(/^\[*\s*Resource#([^|/\]]+)/i);
  if (section) return section[1].trim();
  return plainValue(raw.includes("|") && !raw.includes("[[") ? `[[${raw}]]` : raw);
}

function normalizeHero(h) {
  return {
    slug: slugify(h.name),
    name: String(h.name),
    id: String(h.id).trim(),
    title: clean(h.title),
    roles: list(h.role1, h.role2),
    lanes: list(h.lane1, h.lane2).map((l) => LANES[l] ?? l),
    specialties: list(h.specialty1, h.specialty2),
    // "[[Patch Notes/1.6.66|22 March 2022]]": the date, not the link.
    release: plainValue(clean(h.release_date)),
    year: clean(h.release_year) ?? extractYear(h.release_date),
    resource: resourceOf(h.resource),
    damageType: clean(h.dmg_type),
    attackType: clean(h.atk_type),
    region: clean(h.region),
    ratings: {
      offense: count(h.ratings?.offense),
      durability: count(h.ratings?.durability),
      abilityEffects: count(h.ratings?.control_effect ?? h.ratings?.ability_effects),
      difficulty: count(h.ratings?.difficulty),
    },
    stats: h.stats && typeof h.stats === "object" ? normalizeStats(h.stats) : null,
  };
}

/**
 * A hand edit can blank or delete a hero's module entry (Argus vanished for a week, with his pages).
 * Released heroes never leave the game, so `previous` stands in for such entries by game id and `warn`
 * reports it. Blank entries without a previous record are still left out.
 */
export function normalizeHeroes(raw, previous = [], warn = console.warn) {
  const before = new Map((Array.isArray(previous) ? previous : []).map((h) => [h.id, h]));
  const heroes = [];

  for (const [key, h] of Object.entries(raw)) {
    if (key === "Mystery Hero" || !h || typeof h !== "object" || empty(h.id)) continue;
    if (!empty(h.name)) {
      heroes.push(normalizeHero(h));
      continue;
    }
    const kept = before.get(String(h.id).trim());
    if (kept) {
      warn(`Module:Hero/data: entry "${key}" (id ${h.id}) has no name, previous record kept`);
      heroes.push(kept);
    } else {
      warn(`Module:Hero/data: entry "${key}" (id ${h.id}) has no name, left out`);
    }
  }

  const ids = new Set(heroes.map((h) => h.id));
  const slugs = new Set(heroes.map((h) => h.slug));
  for (const h of before.values()) {
    // A renamed hero keeps its id; a slug already taken means the same hero
    // under another id: neither is kept twice.
    if (ids.has(h.id) || slugs.has(h.slug)) continue;
    warn(`Module:Hero/data: ${h.name} (id ${h.id}) missing from the module, previous record kept`);
    heroes.push(h);
  }

  return heroes.sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
