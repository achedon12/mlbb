/**
 * Hero skills: the official sheet (via arena.rone.dev) wins per slot for name, description, cooldown and
 * cost; the Fandom wiki, which lags behind the game, fills the rest. Official skills match by name, else by
 * position when the sheet has exactly four; heroes with a fifth skill and no common name keep the wiki's.
 */
import { withoutTags } from "./wikitext.mjs";

const key = (name) => String(name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Attribute placeholders left unexpanded in official texts ("<1005>"), read from their contexts.
 * `<1998>` is left out: its contexts do not settle it.
 */
const ATTRIBUTE_CODES = {
  1005: "HP",
  1020: "Physical Attack",
  1030: "Magic Power",
  1060: "Physical Defense",
  1070: "Magic Defense",
  1997: "HP",
  1999: "Hybrid Defense",
};

/**
 * Unreadable placeholder or damage missing its base value ("dealing (+100% Total Physical Attack)"):
 * the wiki's text is then preferred.
 */
export function officialTextDefective(raw) {
  const text = String(raw ?? "");
  if ([...text.matchAll(/<(\d{4})>/g)].some((m) => !ATTRIBUTE_CODES[m[1]])) return true;
  return /\b(?:deal|deals|dealing|equal to)\s+\(\+/i.test(cleanOfficialText(text));
}

/** Cleans an official description: font tags, line breaks, entities. */
export function cleanOfficialText(raw) {
  return withoutTags(
    String(raw ?? "")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<(\d{4})>/g, (m, code) => ATTRIBUTE_CODES[code] ?? ""),
  )
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\r/g, "")
    .replace(/\s+/g, " ")
    // "250 (+55% Total Physical Attack)": the colour tags sat right against
    // the number and leave no space before the parenthesis once removed.
    .replace(/(\d)\(/g, "$1 (")
    .trim();
}

const numbers = (text) =>
  String(text ?? "")
    .split(/\s*\/\s*/)
    .map((v) => Number(v.trim()))
    .filter((n, _, all) => all.length > 0 && Number.isFinite(n));

/** "CD: 3.5   Energy Cost: 12" → { cooldown: [3.5], cost: [12] } (first level only). */
export function parseCooldownCost(text) {
  const out = {};
  const cd = /CD\s*:\s*(\d+(?:\.\d+)?)/i.exec(String(text ?? ""));
  if (cd) out.cooldown = [Number(cd[1])];
  const cost = /([A-Za-z]+)\s+Cost\s*:\s*(\d+(?:\.\d+)?)/i.exec(String(text ?? ""));
  if (cost) out.cost = [Number(cost[2])];
  return out;
}

/** "9.0 / 8.5 / 8.0" → numbers, or null if anything else. */
export function levelValues(text) {
  const raw = String(text ?? "").trim();
  if (!raw || !/^\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)*$/.test(raw)) return null;
  const list = numbers(raw);
  return list.length ? list : null;
}

/** Every form included; `group` 0 is the base kit, then transformed forms (Lunox, Beatrix…). */
export function officialSkills(sheet) {
  return (sheet?.heroskilllist ?? []).flatMap((g, group) =>
    (g?.skilllist ?? []).map((s) => ({
      // Game identifier: combos refer to the skill through it.
      id: s.skillid ?? null,
      group,
      name: String(s.skillname ?? "").trim(),
      description: cleanOfficialText(s.skilldesc) || null,
      ...(officialTextDefective(s.skilldesc) ? { defective: true } : {}),
      icon: s.skillicon ? String(s.skillicon) : null,
      ...parseCooldownCost(s["skillcd&cost"]),
    })),
  );
}

const SLOTS = 4;

export function matchOfficial(wiki, official) {
  const base = (official ?? []).filter((s) => s.group === 0 && s.name);
  const byName = new Map(base.map((s) => [key(s.name), s]));
  const used = new Set();
  const out = Array.from({ length: SLOTS }, (_, i) => {
    const s = wiki?.[i]?.name ? byName.get(key(wiki[i].name)) : undefined;
    if (s) used.add(s);
    return s ?? null;
  });
  if (base.length === SLOTS) {
    for (let i = 0; i < SLOTS; i += 1) if (!out[i] && !used.has(base[i])) out[i] = base[i];
  }
  return out;
}

/** One entry per slot, null when no source fills it; `previous` (last sync) is the last resort. */
export function mergeSkills({ wiki = [], official = [], previous = [] } = {}) {
  const matched = matchOfficial(wiki, official);
  const list = [];
  for (let i = 0; i < SLOTS; i += 1) {
    const o = matched[i];
    const w = wiki[i] ?? null;
    const old = previous[i] ?? null;
    const name = o?.name || w?.name || old?.name || null;
    // The wiki only completes the official skill it describes: on a renamed
    // (revamped) skill, its text and figures belong to the old kit.
    const wikiSame = !o || (w?.name && key(w.name) === key(o.name)) ? w : null;
    // A defective official text gives way to the wiki's text of the same skill.
    const officialText = o?.defective && wikiSame?.description ? null : o?.description;
    const description = officialText ?? wikiSame?.description ?? old?.description ?? null;
    if (!name && !description) {
      list.push(null);
      continue;
    }
    const entry = { name, description };
    const cooldown = o?.cooldown ?? wikiSame?.cooldown ?? null;
    const cost = o?.cost ?? wikiSame?.cost ?? null;
    if (cooldown) entry.cooldown = cooldown;
    if (cost) entry.cost = cost;
    list.push(entry);
  }
  // A hero no source describes keeps nothing rather than four empty slots.
  return list.some(Boolean) ? list : [];
}
