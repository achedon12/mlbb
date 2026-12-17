/**
 * Hero base stats merged field by field from three incomplete sources: official patch notes (dated, only
 * what changed), Liquipedia (level 1 only, well maintained) and the Fandom module (levels 1/15 and range,
 * no longer maintained).
 * - level 1: latest patch note value, else Liquipedia, else Fandom;
 * - level 15: level 1 + 14 × growth (the game's formula), growth from the latest note else Fandom, so it
 *   stays consistent with the corrected level 1;
 * - attack range: patch note, else Fandom.
 * Liquipedia/patch-note disagreements are returned for the sync log.
 */
import { splitUnlabelled } from "./patch-parser.mjs";
import { compareVersions } from "./patch-version.mjs";

/** Pairs read at levels 1 and 15, by field prefix. */
const LEVELLED = ["hp", "mana", "physical_atk", "physical_def", "magic_def"];

/** Patch note labels of the "Attributes" section, to the stat they set. */
const LABELS = [
  [/^(?:base )?hp$/i, ["hp1"]],
  [/^hp growth(?: per level|\/level)?$/i, ["hp_growth"]],
  [/^(?:base )?mana$/i, ["mana1"]],
  [/^mana growth(?: per level|\/level)?$/i, ["mana_growth"]],
  [/^(?:base )?(?:physical )?attack$/i, ["physical_atk1"]],
  [/^(?:base )?physical attack$/i, ["physical_atk1"]],
  [/^(?:physical )?attack growth(?: per level|\/level)?$/i, ["physical_atk_growth"]],
  [/^(?:base )?physical defense$/i, ["physical_def1"]],
  [/^physical defense growth(?: per level|\/level)?$/i, ["physical_def_growth"]],
  [/^(?:base )?magic defense$/i, ["magic_def1"]],
  [/^magic defense growth(?: per level|\/level)?$/i, ["magic_def_growth"]],
  [/^(?:base )?hybrid defense$/i, ["physical_def1", "magic_def1"]],
  [/^(?:base )?hp regen(?:eration)?(?: per second|\/s)?$/i, ["hp_regen1"]],
  [/^(?:base )?movement speed$/i, ["movement_spd"]],
  [/^basic attack range$/i, ["basic_atk_range"]],
];

const number = (v) => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*$/.exec(String(v ?? ""));
  return m ? Number(m[1]) : null;
};

/** A number, optionally with a unit ("22.4 per second", "22.4/s"); percentages are not base values. */
const noteNumber = (v) => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*(?:per second|\/\s*s(?:ec(?:ond)?)?)?\s*$/i.exec(String(v ?? ""));
  return m ? Number(m[1]) : null;
};

/** Number as the stats are stored: a string, at most two decimals, no trailing zeros. */
const text = (n) => String(Math.round(n * 100) / 100);

/**
 * Latest value and version per stat field from the detailed notes. Only "Attributes" sections count: a
 * skill section's "Movement Speed" is a buff, not a base value.
 */
export function patchAttributes(details) {
  const out = {};
  const versions = Object.keys(details ?? {}).sort(compareVersions);
  for (const version of versions) {
    for (const a of details[version]?.adjustments ?? []) {
      if (!a?.slug) continue;
      for (const s of a.sections ?? []) {
        if (!/^(?:base )?attributes?$/i.test(String(s?.name ?? "").trim()) || s.category) continue;
        for (const c of s.changes ?? []) {
          const value = noteNumber(c?.after);
          // A label written without its colon was read as part of the old
          // value by earlier syncs ("Base HP 2594", Hanzo in 2.1.88): it is
          // recovered here, so the notes already stored count too.
          const label = c?.label ?? (c?.before ? splitUnlabelled(c.before).label : null);
          if (value === null || !label) continue;
          const rule = LABELS.find(([re]) => re.test(label.trim()));
          if (!rule) continue;
          for (const field of rule[1]) (out[a.slug] ??= {})[field] = { value, version };
        }
      }
    }
  }
  return out;
}

/** Returns the stats, each field's source, and the Liquipedia/patch-note disagreements. */
export function mergeHeroStats({ fandom, liquipedia, patch } = {}) {
  const f = fandom ?? {};
  const lp = liquipedia ?? {};
  const p = patch ?? {};
  const stats = {};
  const sources = {};
  const conflicts = [];

  const level1 = (key) => {
    const fromLp = number(lp[key]);
    if (p[key]) {
      if (fromLp !== null && fromLp !== p[key].value) conflicts.push({ field: key, liquipedia: fromLp, patch: p[key].value, version: p[key].version });
      return [p[key].value, `patch ${p[key].version}`];
    }
    if (fromLp !== null) return [fromLp, "liquipedia"];
    const fromFandom = number(f[key]);
    return fromFandom !== null ? [fromFandom, "fandom"] : [null, null];
  };

  for (const prefix of LEVELLED) {
    const [v1, source] = level1(`${prefix}1`);
    if (v1 === null) continue;
    stats[`${prefix}1`] = text(v1);
    sources[`${prefix}1`] = source;
    const f1 = number(f[`${prefix}1`]);
    const f15 = number(f[`${prefix}15`]);
    const growth = p[`${prefix}_growth`]?.value ?? (f1 !== null && f15 !== null && f15 >= f1 ? (f15 - f1) / 14 : null);
    // A growth of zero on a stat whose level 1 is not zero is a hole in the
    // module (Zetian's physical attack: 0 and 0), not a flat curve.
    if (growth === null || (growth === 0 && v1 !== 0 && !p[`${prefix}_growth`])) continue;
    stats[`${prefix}15`] = text(v1 + 14 * growth);
    sources[`${prefix}15`] = p[`${prefix}_growth`] ? `patch ${p[`${prefix}_growth`].version}` : "fandom growth";
  }

  for (const key of ["hp_regen1", "movement_spd"]) {
    const [v, source] = level1(key);
    if (v === null) continue;
    stats[key] = text(v);
    sources[key] = source;
  }

  // The module sometimes writes the range as a sentence ("1.8 / 2.6 (Flash
  // Strike)"): kept as it is, the simulator ignores what is not a number.
  if (p.basic_atk_range) {
    stats.basic_atk_range = text(p.basic_atk_range.value);
    sources.basic_atk_range = `patch ${p.basic_atk_range.version}`;
  } else if (f.basic_atk_range) {
    stats.basic_atk_range = number(f.basic_atk_range) === null ? String(f.basic_atk_range) : text(number(f.basic_atk_range));
    sources.basic_atk_range = "fandom";
  }

  return { stats: Object.keys(stats).length ? orderedStats(stats) : null, sources, conflicts };
}

// The stored order of `heroes.json`, kept so a sync diff shows values, not moves.
const ORDER = [
  "hp1", "hp15", "hp_regen1", "mana1", "mana15",
  "physical_atk1", "physical_atk15", "physical_def1", "physical_def15",
  "magic_def1", "magic_def15", "movement_spd", "basic_atk_range",
];

/** Stats in the stored field order. */
export function orderedStats(stats) {
  if (!stats) return null;
  return Object.fromEntries(ORDER.filter((k) => k in stats).map((k) => [k, stats[k]]));
}
