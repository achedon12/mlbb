/**
 * Translates content data into the other languages, always from the dataset's source language (English
 * for wiki/game data, French for the site's own). Cached by source+target+text so only new or changed
 * sentences hit the network. Args: dataset names; `--locale id` narrows targets.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { pause, translateBatch } from "./translation-google.mjs";
import { patchesRebuild } from "./patch-translation.mjs";
import { existsSync } from "node:fs";
import { loadCache, saveCache } from "./translation-cache.mjs";
import { argsWithoutLocale, targetLocales } from "./locales.mjs";
import { applyGlossary, nameRules, restoreNames } from "./translation-glossary.mjs";
import { forgetUntranslated, polishFrench } from "./translation-fr-polish.mjs";
import {
  combineShields,
  forgetLost,
  forgetLostLabels,
  namesPattern,
  restoreListLabel,
  shieldLabels,
  shieldWith,
} from "./translation-shield.mjs";
import {
  DATA_NAMES,
  MODE_SECTION_NAMES,
  MODES_NAMED_SECTIONS,
  effectNames,
  effectNamesPattern,
  restoreEffectNames,
} from "./translation-official-names.mjs";

const cache = await loadCache();
const save = () => saveCache(cache);

/** Everything goes in the URL, so batches are capped in count and length. */
function batches(texts) {
  const groups = [];
  let current = [];
  let size = 0;
  for (const t of texts) {
    const weight = encodeURIComponent(t).length;
    if (current.length >= 10 || (current.length && size + weight > 6000)) {
      groups.push(current);
      current = [];
      size = 0;
    }
    current.push(t);
    size += weight;
  }
  if (current.length) groups.push(current);
  return groups;
}

/** The protected names of `text` that `out` lost. */
function lostNames(text, out, pattern) {
  return (text.match(pattern) ?? []).filter((n) => !out.includes(n));
}

/**
 * `shield` hides parts from the service; a text whose hidden parts did not come back is resent as is. If
 * that loses a `keep` name too, the source text is cached, rather than retranslating the same broken
 * answer every run.
 */
async function prepare(texts, sl, tl, { shield, keep, fallback = false } = {}) {
  const unique = [...new Set(texts.map((t) => String(t).trim()).filter(Boolean))];
  const missing = unique.filter((t) => !(`${sl}|${tl}|${t}` in cache));
  const groups = batches(missing);
  const lost = [];
  for (const [i, batch] of groups.entries()) {
    const sent = shield ? batch.map(shield) : null;
    const outputs = await translateBatch(sent ? sent.map((s) => s.text) : batch, sl, tl);
    // An empty answer is not cached: the text stays in the source language
    // until a later run gets a real translation.
    batch.forEach((o, k) => {
      if (!outputs[k]?.trim()) return;
      const out = sent ? sent[k].restore(outputs[k]) : outputs[k];
      const missed = fallback && keep && out !== null ? lostNames(o, out, keep) : [];
      if (out === null) lost.push(o);
      else if (missed.length) {
        console.log(`\n    ${tl}: kept in ${sl}, the service lost ${missed.join(", ")}`);
        cache[`${sl}|${tl}|${o}`] = o;
      } else cache[`${sl}|${tl}|${o}`] = out;
    });
    process.stdout.write(`\r    ${sl}->${tl} ${i + 1}/${groups.length} batches`);
    // A long run (the patches) does not lose everything on a network drop.
    if (i % 50 === 49) await save();
    await pause(200);
  }
  if (groups.length) process.stdout.write("\n");
  if (lost.length) await prepare(lost, sl, tl, { keep, fallback: true });
}

/** Short values the service mistranslates out of context ("Female" → "Femelle"), set ahead of the cache. */
const FIXED = {
  fr: { Male: "Homme", Female: "Femme" },
  it: { Male: "Uomo", Female: "Donna" },
  es: { Male: "Hombre", Female: "Mujer" },
  pt: { Male: "Homem", Female: "Mulher" },
  id: { Male: "Laki-laki", Female: "Perempuan" },
  fil: { Male: "Lalaki", Female: "Babae" },
  th: { Male: "ชาย", Female: "หญิง" },
  ru: { Male: "Мужской", Female: "Женский" },
};

const tr = (sl, tl) => (t) => {
  if (!t) return t;
  const key = String(t).trim();
  return (sl === "en" ? FIXED[tl]?.[key] : undefined) ?? cache[`${sl}|${tl}|${key}`] ?? t;
};

const HERO_NAMES = JSON.parse(await readFile("src/data/game/heroes.json", "utf8")).map((h) => h.name);
const heroNames = new Map();
const HERO_SET = new Set(HERO_NAMES);

/**
 * Names hidden behind numbered markers: in a sentence the service translates them ("Novarie",
 * "Légendes mobiles") in ways no rule can reliably undo.
 */
const NAMES_RE = namesPattern(HERO_NAMES);
const shieldNames = shieldWith(NAMES_RE);

/** Drops cached translations made before the name was shielded, so they are redone. */
function forgetLostNames(texts, sl, tl, pattern) {
  const dropped = forgetLost(cache, texts, sl, tl, pattern).length;
  if (dropped) console.log(`    ${tl}: ${dropped} translations had lost a protected name, translated again`);
  return dropped;
}

async function heroNameRules(tl) {
  if (!heroNames.has(tl)) {
    await prepare(HERO_NAMES, "en", tl);
    heroNames.set(tl, nameRules(new Map(HERO_NAMES.map((n) => [n, cache[`en|${tl}|${n}`]])), tl));
  }
  return heroNames.get(tl);
}

/** Same, with the hero names restored. Hero stories stop there: a narrative. */
const trNames = (sl, tl, names) => {
  const t = tr(sl, tl);
  // A text that is only a hero name stays as the game writes it: its cache
  // entry is the service's guess at the name (Joy as "Joie", Lukas as
  // "Lucas"), kept to recognise the name in sentences, never to show it.
  return (x) => (x ? (HERO_SET.has(String(x).trim()) ? x : restoreNames(t(x), x, names)) : x);
};

/**
 * Corrected after the cache (list label, `translation-glossary.mjs`), so old entries are fixed without
 * new requests.
 */
const trGame = (sl, tl, names) => {
  const t = trNames(sl, tl, names);
  return (x) => (x ? applyGlossary(restoreListLabel(t(x), x), tl, "data") : x);
};

const collect = (rebuild) => (d) => {
  const out = [];
  rebuild(d, (x) => {
    if (x) out.push(x);
    return x;
  });
  return out;
};

// ── Per-dataset configuration ──────────────────────────────────────
function storiesTexts(d) {
  const out = [];
  for (const h of Object.values(d)) {
    if (h.tagline) out.push(h.tagline);
    out.push(...(h.lore ?? []), ...(h.trivia ?? []));
    if (h.profile) {
      for (const c of ["title", "species", "gender", "age", "origin"]) if (h.profile[c]) out.push(h.profile[c]);
      out.push(...(h.profile.affiliations ?? []), ...(h.profile.relations ?? []), ...(h.profile.powers ?? []));
    }
  }
  return out;
}
function storiesRebuild(d, t) {
  const tl_ = (list) => (list ?? []).map(t);
  const o = {};
  for (const [slug, h] of Object.entries(d)) {
    const f = h.profile;
    o[slug] = {
      tagline: t(h.tagline),
      lore: tl_(h.lore),
      headings: h.headings ?? [],
      trivia: tl_(h.trivia),
      profile: f
        ? {
            fullName: f.fullName,
            title: t(f.title),
            species: t(f.species),
            gender: t(f.gender),
            age: t(f.age),
            origin: t(f.origin),
            // "December 29", written in English by the sync.
            birthday: t(f.birthday),
            affiliations: tl_(f.affiliations),
            relations: tl_(f.relations),
            powers: tl_(f.powers),
          }
        : null,
    };
  }
  return o;
}

function skillsTexts(d) {
  const out = [];
  for (const l of Object.values(d)) for (const c of l) if (c?.description) out.push(c.description);
  return out;
}
const skillsRebuild = (d, t) =>
  Object.fromEntries(
    // Name, cooldown and cost stay as in the game: only the description is prose.
    Object.entries(d).map(([s, l]) => [s, l.map((c) => (c ? { ...c, description: t(c.description) } : c))]),
  );

function modesTexts(d) {
  const out = [];
  for (const m of d) {
    if (m.description) out.push(m.description);
    for (const s of m.sections ?? []) {
      out.push(s.title);
      for (const e of s.elements ?? []) out.push(e.text);
    }
  }
  return out;
}
/** Sub-mode and game-name sections keep the game's title (the service wrote "Ravager", "Échecs TD"). */
const sectionTitle = (m, s, t) => (MODES_NAMED_SECTIONS.has(m.slug) || MODE_SECTION_NAMES.has(s.title) ? s.title : t(s.title));
const modesRebuild = (d, t) =>
  d.map((m) => ({
    ...m,
    description: t(m.description),
    sections: (m.sections ?? []).map((s) => ({
      title: sectionTitle(m, s, t),
      elements: (s.elements ?? []).map((e) => ({ type: e.type, text: t(e.text) })),
    })),
  }));

const FIELDS_ITEM = ["summary", "bonus", "unique", "passive", "active", "bestFor"];
/** Fields that open with the effect's name ("Deter: When hit…"), kept in English. */
const FIELDS_EFFECT = new Set(["unique", "passive", "active"]);
function itemsTexts(d) {
  const out = [];
  for (const o of d) for (const c of FIELDS_ITEM) if (o[c]) out.push(o[c]);
  return out;
}
const itemsRebuild = (d, t) =>
  d.map((o) => ({
    ...o,
    ...Object.fromEntries(
      FIELDS_ITEM.map((c) => [c, o[c] ? (FIELDS_EFFECT.has(c) ? restoreEffectNames(t(o[c]), o[c]) : t(o[c])) : o[c]]),
    ),
  }));

const tierNotesTexts = (d) => Object.values(d);
const tierNotesRebuild = (d, t) => Object.fromEntries(Object.entries(d).map(([s, v]) => [s, t(v)]));

/** A data file written in TypeScript: it only imports types, so once transpiled it is plain data. */
async function importTs(file) {
  const { default: ts } = await import("typescript");
  const js = ts.transpileModule(await readFile(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
}

/** Hand-written French hero analyses; only the prose is translated, the app merges the rest back. */
async function loadAnalyses() {
  const dir = "src/data/heroes";
  const out = [];
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".ts") && f !== "index.ts").sort()) {
    for (const list of Object.values(await importTs(`${dir}/${file}`))) if (Array.isArray(list)) out.push(...list);
  }
  return out;
}

/** Item, talent and spell names (written in English on the site) and the game's name go behind markers. */
const PRIVATE = String.fromCharCode(0xe000);
const { talents, battleSpells } = await importTs("src/data/emblems.ts");
const GAME_TERMS = [
  ...new Set([
    ...JSON.parse(await readFile("src/data/game/items/en.json", "utf8")).map((o) => o.name),
    ...talents.map((x) => x.name),
    ...battleSpells.map((x) => x.name),
    // Blessings the patch notes name: the items of the roam and jungle boots.
    "Roaming Blessings",
    "Roaming Blessing",
    "Ice Retribution",
    "Flame Retribution",
    "Bloody Retribution",
    // Arcade sub-modes (`translation-official-names.mjs`).
    ...DATA_NAMES,
  ]),
]
  .filter((n) => n.length > 3)
  .sort((a, b) => b.length - a.length);
const TERMS_RE = namesPattern(GAME_TERMS);
/**
 * Game names, item, talent and spell names stay as the game writes them ("[Book of Sages]" came back
 * translated).
 */
const GAME_RE = namesPattern([...HERO_NAMES, ...GAME_TERMS]);
const shieldGame = shieldWith(GAME_RE);
/**
 * Item effect names in the notes ("[Unique Passive - Deter]"), which the service translated inconsistently.
 */
const EFFECT_NAMES = [
  ...JSON.parse(await readFile("src/data/game/items/en.json", "utf8")).flatMap((o) =>
    [o.unique, o.passive, o.active].flatMap(effectNames),
  ),
  "Encourage",
  "Favor",
  "Dire Hit",
  "Conceal",
];
const PATCH_RE = new RegExp(`${GAME_RE.source}|${effectNamesPattern(EFFECT_NAMES).source}`, "gu");
/** List labels ("a. Rare Skins") travel behind a marker too: the service read "a." as a word. */
const shieldPatches = combineShields(shieldWith(PATCH_RE), shieldLabels);
/**
 * Skill names stay in English, as on the skill sheets. Two words or more only: one-word names are often
 * plain words. French skills and combos only.
 */
const SKILL_NAMES = Object.values(JSON.parse(await readFile("src/data/game/skills/en.json", "utf8")))
  .flat()
  .map((s) => s?.name)
  .filter((n) => n && n.split(/\s+/).length >= 2);
const SKILLS_RE = namesPattern([...HERO_NAMES, ...GAME_TERMS, ...SKILL_NAMES]);
/**
 * French: skill names shielded, `translation-fr-polish.mjs` applied on output, and cached translations
 * that kept an English sentence resent.
 */
const FRENCH_SKILLS = { shield: shieldWith(SKILLS_RE), forget: SKILLS_RE, polish: true };
const FRENCH = { polish: true };
/**
 * Latin alphabets lose names by translating them ("Joie"); Russian and Thai transliterate, which
 * `restoreNames` undoes, so there only the other protected names count.
 */
const forgetGame = (tl) => (tl === "ru" || tl === "th" ? TERMS_RE : GAME_RE);
function shieldTerms(text) {
  const terms = [];
  const shielded = text.replace(TERMS_RE, (m) => `${PRIVATE}${terms.push(m) - 1}${PRIVATE}`);
  return { shielded, terms };
}
/** Terms back in place; a marker the service dropped takes its term with it, so the text is kept only if all came back. */
function unshieldTerms(output, terms, fallback) {
  const found = new Set();
  const text = output.replace(new RegExp(`${PRIVATE}\\s*(\\d+)\\s*${PRIVATE}`, "g"), (_, n) => {
    found.add(Number(n));
    return terms[Number(n)] ?? "";
  });
  return found.size === terms.length ? text : fallback;
}
/**
 * French MOBA jargon reworded before sending ("tank d'engagement" became a betrothal tank). Nouns only:
 * the verb "engager" also means "to involve".
 */
const JARGON = [
  [/\b(Tank|Roam) d'engagement\b/g, "$1 initiateur"],
  [/\b([dl])'engagement\b/g, "$1'initiation"],
  [/\bL'engagement\b/g, "L'initiation"],
  [/\bun engagement\b/g, "une initiation"],
  [/\bEngagement\b/g, "Initiation"],
  [/\bengagements?\b/g, (m) => (m.endsWith("s") ? "initiations" : "initiation")],
  [/\bfiles? classées?\b/g, (m) => (m.startsWith("files") ? "parties classées" : "partie classée")],
];
const clarifyJargon = (text) => JARGON.reduce((s, [pattern, by]) => s.replace(pattern, by), text);

const analysesRebuild = (d, tr) => {
  const t = (x) => {
    const { shielded, terms } = shieldTerms(clarifyJargon(x));
    // A text whose markers did not survive stays in French (the application
    // falls back to the source), rather than lose an item name.
    return unshieldTerms(tr(shielded), terms, x);
  };
  return Object.fromEntries(
    d.map((a) => [
      a.slug,
      {
        summary: t(a.summary),
        // Paragraph by paragraph: the blank line between them survives.
        analysis: a.analysis.split("\n\n").map(t).join("\n\n"),
        skills: a.skills.map((c) => t(c.description)),
        strengths: a.strengths.map(t),
        weaknesses: a.weaknesses.map(t),
        builds: a.builds.map((b) => ({ name: t(b.name), context: t(b.context) })),
      },
    ]),
  );
};

/** Combos: only `description` fields (text or list of texts) are translated, wherever they are. */
function descriptionsRebuild(d, t) {
  if (Array.isArray(d)) return d.map((x) => descriptionsRebuild(x, t));
  if (!d || typeof d !== "object") return d;
  return Object.fromEntries(
    Object.entries(d).map(([k, v]) => {
      if (k !== "description") return [k, descriptionsRebuild(v, t)];
      return [k, typeof v === "string" ? t(v) : Array.isArray(v) ? v.map((x) => (typeof x === "string" ? t(x) : x)) : v];
    }),
  );
}

/**
 * `file`: source outside the dataset folder; `extract` keeps the part to translate. `optional`: skipped
 * while the source does not exist.
 */
const GAMES = {
  // `narrative`: prose where game words are ordinary words, no glossary.
  // English-sourced datasets are translated from English only, never from another translation.
  // `shield`: names hidden from the service. `forget`: names whose loss sends a cached translation back.
  stories: { source: "en", narrative: true, shield: shieldNames, forget: namesPattern([]), texts: storiesTexts, rebuild: storiesRebuild },
  skills: { source: "en", shield: shieldGame, forget: forgetGame, french: FRENCH_SKILLS, texts: skillsTexts, rebuild: skillsRebuild },
  modes: { source: "en", shield: shieldGame, forget: forgetGame, french: FRENCH, texts: modesTexts, rebuild: modesRebuild },
  items: { source: "en", shield: shieldGame, forget: forgetGame, french: FRENCH, texts: itemsTexts, rebuild: itemsRebuild },
  "tier-notes": { source: "fr", shield: shieldGame, texts: tierNotesTexts, rebuild: tierNotesRebuild },
  analyses: { source: "fr", load: loadAnalyses, texts: collect(analysesRebuild), rebuild: analysesRebuild },
  // Patch notes list heroes by name, and the service turned Chip into "Puce",
  // Joy into "Joie" and Lukas into "Lucas": every protected name counts.
  // `labels`: a cached translation that lost its list label goes back too.
  patches: {
    source: "en",
    shield: shieldPatches,
    forget: PATCH_RE,
    labels: true,
    file: "src/data/game/patches.json",
    extract: (d) => d.details,
    texts: collect(patchesRebuild),
    rebuild: patchesRebuild,
  },
  combos: {
    source: "en",
    file: "src/data/game/combos.json",
    optional: true,
    shield: shieldGame,
    forget: forgetGame,
    french: FRENCH_SKILLS,
    texts: collect(descriptionsRebuild),
    rebuild: descriptionsRebuild,
  },
};

const requests = argsWithoutLocale();
for (const name of requests) if (!(name in GAMES)) throw new Error(`Unknown dataset: ${name}`);

for (const [name, cfg] of Object.entries(GAMES)) {
  if (requests.length && !requests.includes(name)) continue;
  const file = cfg.file ?? `src/data/game/${name}/${cfg.source}.json`;
  if (!cfg.load && !existsSync(file)) {
    if (cfg.optional) {
      console.log(`${name}: ${file} missing, nothing to translate`);
      continue;
    }
    throw new Error(`Missing source: ${file}`);
  }
  const raw = cfg.load ? await cfg.load() : JSON.parse(await readFile(file, "utf8"));
  const source = cfg.extract ? cfg.extract(raw) : raw;
  const all = cfg.texts(source);
  console.log(`${name} (${cfg.source}): ${new Set(all.map((x) => String(x).trim())).size} unique texts`);
  await mkdir(`src/data/game/${name}`, { recursive: true });
  for (const tl of targetLocales(cfg.source)) {
    const french = tl === "fr" ? cfg.french : undefined;
    const shieldFn = french?.shield ?? cfg.shield;
    const forget = french?.forget ?? (typeof cfg.forget === "function" ? cfg.forget(tl) : cfg.forget);
    const shield = shieldFn ? { shield: shieldFn, keep: forget } : {};
    if (forget) forgetLostNames(all, cfg.source, tl, forget);
    if (french?.polish) {
      const dropped = forgetUntranslated(cache, all, cfg.source, tl).length;
      if (dropped) console.log(`    ${tl}: ${dropped} translations had left an English sentence, translated again`);
    }
    if (cfg.labels) {
      const dropped = forgetLostLabels(cache, all, cfg.source, tl).length;
      if (dropped) console.log(`    ${tl}: ${dropped} translations had lost a list label, translated again`);
    }
    await prepare(all, cfg.source, tl, shield);
    const t = tr(cfg.source, tl);
    // Second pass: an HTML block whose translation lost its tags
    // falls back to its texts one by one, which then need translating too.
    const missing = [];
    cfg.rebuild(source, (x) => {
      if (x && !(`${cfg.source}|${tl}|${String(x).trim()}` in cache)) missing.push(x);
      return t(x);
    });
    await prepare(missing, cfg.source, tl, shield);
    const names = await heroNameRules(tl);
    const game = cfg.narrative ? trNames(cfg.source, tl, names) : trGame(cfg.source, tl, names);
    const tree = cfg.rebuild(source, french?.polish ? (x) => (x ? polishFrench(game(x), x) : x) : game);
    await writeFile(`src/data/game/${name}/${tl}.json`, JSON.stringify(tree, null, 2) + "\n");
    await save();
    console.log(`  ${name}/${tl}.json`);
  }
}
console.log("Data translated.");
