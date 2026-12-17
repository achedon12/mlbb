/**
 * Skin catalogue merged from the Fandom skin module (rich but stale since October 2026), hero-page
 * "Avatar icons" galleries (ids), Liquipedia galleries (confirm release) and monthly StarLight/Collector
 * pages (dates). Only released skins are listed (`skinRelease`); module fields are cross-checked and a
 * short corrections table covers what no rule can.
 */
import { normalizeNameSkin } from "./gallery.mjs";
import { skinRelease } from "./release.mjs";

/** One `{{Skin |name= |type= |availability= }}` template per skin. */
export function parseLiquipediaSkins(wikitext) {
  const skins = [];
  for (const block of String(wikitext).matchAll(/\{\{\s*Skin\s*\n([\s\S]*?)\n\s*\}\}/gi)) {
    const field = (name) =>
      block[1].match(new RegExp(`^\\s*\\|\\s*${name}\\s*=[ \\t]*(.*)$`, "im"))?.[1]?.trim() || null;
    const name = field("name");
    if (name) skins.push({ name, type: field("type"), availability: field("availability") });
  }
  return skins;
}

/** Module misspellings fixed in the shown free text ("Avaliable", "Annual Starlight", "Obtain via"). */
const TYPOS = [
  [/\bAvaliable\b/g, "Available"],
  [/\bavaliable\b/g, "available"],
  [/\bAvailible\b/g, "Available"],
  [/\bStarlight\b/g, "StarLight"],
  [/\bObtain via\b/g, "Obtained via"],
];

/** A free-text field with the known misspellings fixed; other values as they are. */
export function fixTypos(value) {
  if (typeof value !== "string") return value;
  return TYPOS.reduce((text, [pattern, fixed]) => text.replace(pattern, fixed), value);
}

/**
 * Corrections no rule can make, each with evidence. Applied only while the module still holds `from`;
 * `to: null` removes a known-wrong value.
 */
export const SKIN_CORRECTIONS = [
  {
    // Sold since Sora's release (18 December 2025); the module says 2026.
    // Evidence: https://liquipedia.net/mobilelegends/Sora/Gallery
    hero: "sora",
    id: "1312",
    field: "release",
    from: "2026-12-18",
    to: "2025-12-18",
  },
  {
    // Same wrong year as Sora's; exact date unknown, so no date rather than a wrong one.
    // Evidence: https://liquipedia.net/mobilelegends/Balmond/Gallery ("Ironhide Berserker", Season 39).
    hero: "balmond",
    id: "100210",
    field: "release",
    from: "2026-12-18",
    to: null,
  },
];

/** A skin with the corrections of the table applied, and those applied. */
export function applyCorrections(hero, skin, corrections = SKIN_CORRECTIONS) {
  let fixed = skin;
  const applied = [];
  for (const c of corrections) {
    if (c.hero !== hero || c.id !== skin.id || fixed[c.field] !== c.from) continue;
    fixed = { ...fixed, [c.field]: c.to };
    applied.push(c);
  }
  return { skin: fixed, applied };
}

/**
 * Module ids checked against the hero page's "Avatar icons" gallery (game ids in file names). When the
 * gallery gives a module skin's id to a skin the module lacks and lists the module skin under another free
 * id, the module mixed them up (Obsidia: "Magitech Wraith" is 1303, not "Imperatrix Arashi"): the
 * gallery's id wins. Returns the fixed list and the changes `{ name, from, to }`.
 */
export function reconcileIds(fromModule, gallery = []) {
  const nameById = new Map(gallery.map((a) => [a.id, normalizeNameSkin(a.name)]));
  const idByName = new Map(gallery.map((a) => [normalizeNameSkin(a.name), a.id]));
  const moduleIds = new Set(fromModule.map((s) => s.id));
  const moduleNames = new Set(fromModule.map((s) => normalizeNameSkin(s.name)));
  const changes = [];
  const skins = fromModule.map((s) => {
    const name = normalizeNameSkin(s.name);
    const owner = nameById.get(s.id);
    const galleryId = idByName.get(name);
    // Someone else at this id, missing from the module; and a free id for this skin.
    if (!owner || owner === name || moduleNames.has(owner)) return s;
    if (!galleryId || galleryId === s.id || moduleIds.has(galleryId)) return s;
    changes.push({ name: s.name, from: s.id, to: galleryId });
    return { ...s, id: galleryId };
  });
  return { skins, changes };
}

const seasonOf = (text, pattern) => {
  const m = String(text ?? "").trim().match(pattern);
  return m ? Number(m[1]) : null;
};

/**
 * Season label vs acquisition text ("S39" vs "Season 31"): Liquipedia settles it when it agrees with one,
 * otherwise the less structured text is dropped. Null when they agree.
 */
export function checkSeason(skin, liquipediaAvailability = null) {
  const label = seasonOf(skin.label, /^S(\d+)$/i);
  const text = seasonOf(skin.price?.other, /^Season\s+(\d+)$/i);
  if (label == null || text == null || label === text) return { skin, change: null };
  const lp = seasonOf(liquipediaAvailability, /^Season\s+(\d+)$/i);
  if (lp === text) {
    return { skin: { ...skin, label: `S${text}` }, change: `label S${label} → S${text} (Liquipedia: Season ${lp})` };
  }
  const price = { ...skin.price };
  if (lp === label) {
    price.other = `Season ${label}`;
    return { skin: { ...skin, price }, change: `"Season ${text}" → "Season ${label}" (label S${label}, Liquipedia: Season ${lp})` };
  }
  delete price.other;
  return { skin: { ...skin, price }, change: `"Season ${text}" dropped (label S${label}, no source settles it)` };
}

/** "2026/05 Starlight Member", Liquipedia's availability of a StarLight skin, as "2026-05". */
export function liquipediaMonth(availability) {
  const m = String(availability ?? "").match(/^(\d{4})\/(\d{2})\s+starlight\b/i);
  return m ? `${m[1]}-${m[2]}` : null;
}

/** "2025/11 StarLight Member" moved to another month ("2025-12"). */
const withMonth = (text, month) =>
  typeof text === "string" && /^\d{4}-\d{2}$/.test(month ?? "")
    ? text.replace(/^\d{4}\/\d{2}(?=\s+StarLight\b)/, month.replace("-", "/"))
    : text;

/** Availability as the module words it, from Liquipedia's wording. */
function availabilityFrom(liquipedia) {
  if (!liquipedia) return null;
  if (/store|shop/i.test(liquipedia)) return "Available";
  return "Limited";
}

/**
 * Released skins per hero, merged from the module, hero-page avatars, Liquipedia (null if it did not
 * answer: dates decide then), monthly events and the heroes. Returns `skins`, plus `added`, `hidden` and
 * `fixes` for the sync log.
 */
export function mergeSkins({ moduleSkins, avatars = {}, liquipedia = null, events = [], heroes, now = Date.now() }) {
  // A series entry, found by skin name, or by id when no other skin has that name.
  const byId = new Map();
  const byName = new Map();
  for (const e of events) {
    if (e.none || !e.month || !e.hero) continue;
    if (e.id) byId.set(`${e.hero}:${e.id}`, e);
    if (e.skin) byName.set(`${e.hero}:${normalizeNameSkin(e.skin)}`, e);
  }

  const skins = {};
  const added = [];
  const hidden = [];
  const fixes = [];

  // Ids first, for every hero: the ids taken below must be the right ones.
  const reconciled = {};
  for (const [slug, list] of Object.entries(moduleSkins)) {
    const { skins: fixed, changes } = reconcileIds(list, avatars[slug]);
    reconciled[slug] = fixed;
    for (const c of changes) fixes.push({ hero: slug, id: c.to, name: c.name, fix: `id ${c.from} → ${c.to} (hero page gallery)` });
  }
  const takenIds = new Set(Object.values(reconciled).flat().map((s) => s.id));

  for (const hero of heroes) {
    const slug = hero.slug;
    const listedOnLiquipedia = liquipedia?.[slug]
      ? new Map(liquipedia[slug].map((s) => [normalizeNameSkin(s.name), s]))
      : null;

    const fromModule = reconciled[slug] ?? [];
    const names = new Set(fromModule.map((s) => normalizeNameSkin(s.name)));
    const ids = new Set(fromModule.map((s) => s.id));
    const known = new Set([...names, ...(avatars[slug] ?? []).map((a) => normalizeNameSkin(a.name))]);

    // An id match is trusted unless the entry names another skin of the hero:
    // a wrong id must not give a skin the month of another one.
    const event = (s) => {
      const name = normalizeNameSkin(s.name);
      const named = byName.get(`${slug}:${name}`);
      if (named) return named;
      const e = byId.get(`${slug}:${s.id}`);
      if (!e) return null;
      const entryName = normalizeNameSkin(e.skin ?? "");
      return entryName !== name && known.has(entryName) ? null : e;
    };

    // Skins the module lacks: same id or same name means the same skin
    // (the gallery sometimes spells it differently: "Soryu Maiden").
    const fromPage = (avatars[slug] ?? [])
      .filter((a) => !ids.has(a.id) && !names.has(normalizeNameSkin(a.name)) && !takenIds.has(a.id))
      .map((a) => {
        const lp = listedOnLiquipedia?.get(normalizeNameSkin(a.name));
        return {
          id: a.id,
          name: a.name,
          release: null,
          availability: availabilityFrom(lp?.availability),
          rarity: null,
          label: event(a)?.series ?? lp?.type ?? null,
          price: {},
          fromPage: true,
        };
      });

    const list = [];
    for (const s of [...fromModule, ...fromPage]) {
      const { fromPage: isNew, ...raw } = s;
      const note = (fix) => fixes.push({ hero: slug, id: raw.id, name: raw.name, fix });
      const lp = listedOnLiquipedia?.get(normalizeNameSkin(raw.name)) ?? null;

      const corrected = applyCorrections(slug, raw);
      for (const c of corrected.applied) note(`${c.field} ${c.from} → ${c.to ?? "none"} (corrections table)`);
      const season = checkSeason(corrected.skin, lp?.availability);
      if (season.change) note(season.change);
      const skin = {
        ...season.skin,
        availability: fixTypos(season.skin.availability),
        label: fixTypos(season.skin.label),
        price: Object.fromEntries(Object.entries(season.skin.price ?? {}).map(([k, v]) => [k, fixTypos(v)])),
      };
      if (JSON.stringify(skin) !== JSON.stringify(season.skin)) note("misspelling fixed");

      const verdict = skinRelease(skin, {
        confirmed: Boolean(lp),
        month: event(skin)?.month ?? liquipediaMonth(lp?.availability),
        base: skin.id === hero.id,
        heroRelease: hero.release ?? null,
        now,
      });
      const entry = { hero: slug, id: skin.id, name: skin.name };
      if (!verdict.released) {
        hidden.push(entry);
        continue;
      }
      if (verdict.dateFix) note(`release ${skin.release} → ${verdict.release ?? "none"} (${verdict.dateFix})`);
      // The acquisition text names the StarLight month too: it follows the date.
      const price =
        verdict.dateFix === "series month" && skin.price?.other
          ? { ...skin.price, other: withMonth(skin.price.other, verdict.release) }
          : skin.price;
      if (isNew) added.push(entry);
      list.push({ ...skin, price, release: verdict.release, released: true });
    }
    list.sort((a, b) => a.id.localeCompare(b.id));
    if (list.length) skins[slug] = list;
  }

  return { skins, added, hidden, fixes };
}
