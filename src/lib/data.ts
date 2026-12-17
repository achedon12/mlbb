import combosEn from "@/data/game/combos.json";
import combosFr from "@/data/game/combos/fr.json";
import combosIt from "@/data/game/combos/it.json";
import combosEs from "@/data/game/combos/es.json";
import combosId from "@/data/game/combos/id.json";
import combosFil from "@/data/game/combos/fil.json";
import combosTh from "@/data/game/combos/th.json";
import combosPt from "@/data/game/combos/pt.json";
import combosRu from "@/data/game/combos/ru.json";
import skillsEn from "@/data/game/skills/en.json";
import skillsFr from "@/data/game/skills/fr.json";
import skillsIt from "@/data/game/skills/it.json";
import skillsEs from "@/data/game/skills/es.json";
import skillsId from "@/data/game/skills/id.json";
import skillsFil from "@/data/game/skills/fil.json";
import skillsTh from "@/data/game/skills/th.json";
import skillsPt from "@/data/game/skills/pt.json";
import skillsRu from "@/data/game/skills/ru.json";
import modesEn from "@/data/game/modes/en.json";
import modesFr from "@/data/game/modes/fr.json";
import modesIt from "@/data/game/modes/it.json";
import modesEs from "@/data/game/modes/es.json";
import modesId from "@/data/game/modes/id.json";
import modesFil from "@/data/game/modes/fil.json";
import modesTh from "@/data/game/modes/th.json";
import modesPt from "@/data/game/modes/pt.json";
import modesRu from "@/data/game/modes/ru.json";
import storiesEn from "@/data/game/stories/en.json";
import storiesFr from "@/data/game/stories/fr.json";
import storiesIt from "@/data/game/stories/it.json";
import storiesEs from "@/data/game/stories/es.json";
import storiesId from "@/data/game/stories/id.json";
import storiesFil from "@/data/game/stories/fil.json";
import storiesTh from "@/data/game/stories/th.json";
import storiesPt from "@/data/game/stories/pt.json";
import storiesRu from "@/data/game/stories/ru.json";
import generatedHeroes from "@/data/game/heroes.json";
import itemsEn from "@/data/game/items/en.json";
import itemsFr from "@/data/game/items/fr.json";
import itemsIt from "@/data/game/items/it.json";
import itemsEs from "@/data/game/items/es.json";
import itemsId from "@/data/game/items/id.json";
import itemsFil from "@/data/game/items/fil.json";
import itemsTh from "@/data/game/items/th.json";
import itemsPt from "@/data/game/items/pt.json";
import itemsRu from "@/data/game/items/ru.json";
import tierNotesEn from "@/data/game/tier-notes/en.json";
import tierNotesFr from "@/data/game/tier-notes/fr.json";
import tierNotesIt from "@/data/game/tier-notes/it.json";
import tierNotesEs from "@/data/game/tier-notes/es.json";
import tierNotesId from "@/data/game/tier-notes/id.json";
import tierNotesFil from "@/data/game/tier-notes/fil.json";
import tierNotesTh from "@/data/game/tier-notes/th.json";
import tierNotesPt from "@/data/game/tier-notes/pt.json";
import tierNotesRu from "@/data/game/tier-notes/ru.json";
import analysesEn from "@/data/game/analyses/en.json";
import analysesIt from "@/data/game/analyses/it.json";
import analysesEs from "@/data/game/analyses/es.json";
import analysesId from "@/data/game/analyses/id.json";
import analysesFil from "@/data/game/analyses/fil.json";
import analysesTh from "@/data/game/analyses/th.json";
import analysesPt from "@/data/game/analyses/pt.json";
import analysesRu from "@/data/game/analyses/ru.json";
import generatedPatches from "@/data/game/patches.json";
import patchesFr from "@/data/game/patches/fr.json";
import patchesIt from "@/data/game/patches/it.json";
import patchesEs from "@/data/game/patches/es.json";
import patchesId from "@/data/game/patches/id.json";
import patchesFil from "@/data/game/patches/fil.json";
import patchesTh from "@/data/game/patches/th.json";
import patchesPt from "@/data/game/patches/pt.json";
import patchesRu from "@/data/game/patches/ru.json";
import generatedSkins from "@/data/game/skins.json";
import generatedSync from "@/data/game/sync.json";
import generatedStatistics from "@/data/game/statistics.json";
import generatedVisuals from "@/data/game/visuals.json";
import visualSources from "@/data/game/visual-sources.json";
import { analyses } from "@/data/heroes";
import { currentItemName } from "./item-names";
import { listedHeroes, listedSkins, sortIllustrations, type LoneArtwork, type VisualSource } from "./listed";
import { applyOverrides, overridesFolder, readOverrides } from "./lore-overrides";
import type { Locale } from "@/i18n/config";
import type { MeasuredRank } from "./measured-ranks";
import type { PickRates } from "./usage-builds";
import type {
  WikiSkill,
  Hero,
  HeroAnalysis,
  HeroStory,
  GameMode,
  DetailedPatch,
  GeneratedHero,
  GeneratedItem,
  Patch,
  Skin,
  SyncInfo,
  HeroVisuals,
} from "./types";

/** Single access point to the generated game data and the hand-written analyses. */

const VISUALS_EMPTY: HeroVisuals = { portrait: null, icon: null, skins: {} };

const visuals = generatedVisuals.heroes as unknown as Record<string, HeroVisuals>;
const skinsByHero = generatedSkins as unknown as Record<string, Skin[]>;
// Written builds take the current name of renamed items.
const bySlugAnalysis = new Map(
  analyses.map((a) => [a.slug, { ...a, builds: a.builds.map((b) => ({ ...b, items: b.items.map(currentItemName) })) }]),
);

export const allHeroes: Hero[] = listedHeroes(generatedHeroes as unknown as GeneratedHero[]).map((h) => ({
  ...h,
  images: visuals[h.slug] ?? VISUALS_EMPTY,
  skins: listedSkins(skinsByHero[h.slug] ?? []),
  analysis: bySlugAnalysis.get(h.slug) ?? null,
}));

export const heroesBySlug = new Map(allHeroes.map((h) => [h.slug, h]));

// `satisfies`: a language added to LOCALES without its file fails the type check.
const SKILLS = { en: skillsEn, fr: skillsFr, it: skillsIt, es: skillsEs, id: skillsId, fil: skillsFil, th: skillsTh, pt: skillsPt, ru: skillsRu } satisfies Record<Locale, unknown>;
export function skills(locale: Locale): Record<string, (WikiSkill | null)[]> {
  return SKILLS[locale] as unknown as Record<string, (WikiSkill | null)[]>;
}

export interface ComboSkill {
  name: string | null;
  icon: string | null;
  basicAttack?: boolean;
}
export interface ComboHero {
  type: "laning" | "teamfight" | null;
  description: string;
  skills: ComboSkill[];
}
/** Descriptions are English for now: a translation only has to replace its entry here. */
const COMBOS = { en: combosEn, fr: combosFr, it: combosIt, es: combosEs, id: combosId, fil: combosFil, th: combosTh, pt: combosPt, ru: combosRu } satisfies Record<Locale, unknown>;
export function combos(locale: Locale): Record<string, ComboHero[]> {
  return COMBOS[locale] as unknown as Record<string, ComboHero[]>;
}

export const visualsSkills = generatedVisuals.skills as unknown as Record<
  string,
  Record<string, string>
>;

export interface CounterFigure {
  slug: string;
  advantage: number;
}
export interface HeroCounters {
  strong: CounterFigure[];
  weak: CounterFigure[];
  winRate: number | null;
}
export type CountersByRank = Partial<Record<MeasuredRank, HeroCounters>>;
/** A file from before the split by rank (sync not rerun) is filed under `all` instead of breaking the page. */
function byRank(raw: CountersByRank | HeroCounters): CountersByRank {
  return "strong" in raw ? { all: raw } : raw;
}
export const counters: Record<string, CountersByRank> = Object.fromEntries(
  Object.entries(
    generatedStatistics.counters as unknown as Record<string, CountersByRank | HeroCounters>,
  ).map(([slug, c]) => [slug, byRank(c)]),
);

export interface BuildPlayed {
  items: string[];
  emblem: string | null;
  talents: string[];
  spell: string | null;
  winRate: number | null;
  pickRate: number | null;
}
export type BuildsHero = Record<string, Partial<Record<MeasuredRank, BuildPlayed[]>>>;

/** The stats API keeps old item names: they are mapped to the catalogue's once, here. */
type ByHeroLaneRank = Record<string, Record<string, Record<string, unknown>>>;
export function withCurrentItems<T>(byHero: T): T {
  const rename = (b: { items: string[] }) => ({ ...b, items: b.items.map(currentItemName) });
  const out: ByHeroLaneRank = {};
  for (const [hero, byLane] of Object.entries(byHero as ByHeroLaneRank)) {
    out[hero] = {};
    for (const [lane, byRank] of Object.entries(byLane)) {
      out[hero][lane] = Object.fromEntries(
        Object.entries(byRank).map(([rank, v]) => [
          rank,
          Array.isArray(v) ? v.map(rename) : v ? rename(v as { items: string[] }) : v,
        ]),
      );
    }
  }
  return out as T;
}

export const buildsPlayed = withCurrentItems(
  (generatedStatistics as unknown as { builds?: Record<string, BuildsHero> }).builds ?? {},
);

export const pickRatesByRank: PickRates =
  (generatedStatistics as unknown as { rankings?: { byRank?: PickRates } }).rankings?.byRank ?? {};

export interface Teammate {
  slug: string;
  advantage: number;
}
export type TeammatesByRank = Partial<Record<MeasuredRank, Teammate[]>>;
export const teammates =
  (generatedStatistics as unknown as { teammates?: Record<string, TeammatesByRank> }).teammates ?? {};

export interface GuidePlayer {
  items: string[];
  emblem: string | null;
  talents: string[];
  spell: string | null;
  authorRank: number;
  votes: number;
  views: number;
}
export type GuidesHero = Record<string, Partial<Record<MeasuredRank, GuidePlayer>>>;
export const guidesPlayers = withCurrentItems(
  (generatedStatistics as unknown as { guides?: Record<string, GuidesHero> }).guides ?? {},
);

export const patchDetails = generatedPatches.details as unknown as Record<string, DetailedPatch>;

/** A patch not translated yet keeps its English text rather than disappearing. */
const TRANSLATED_PATCHES = {
  fr: patchesFr,
  it: patchesIt,
  es: patchesEs,
  id: patchesId,
  fil: patchesFil,
  th: patchesTh,
  pt: patchesPt,
  ru: patchesRu,
} satisfies Record<Exclude<Locale, "en">, unknown> as unknown as Record<
  Exclude<Locale, "en">,
  Record<string, DetailedPatch>
>;
const patchesByLocale = new Map<Locale, Record<string, DetailedPatch>>();
export function detailedPatches(locale: Locale): Record<string, DetailedPatch> {
  if (locale === "en") return patchDetails;
  let list = patchesByLocale.get(locale);
  if (!list) {
    const translated = TRANSLATED_PATCHES[locale];
    list = Object.fromEntries(Object.entries(patchDetails).map(([v, p]) => [v, translated[v] ?? p]));
    patchesByLocale.set(locale, list);
  }
  return list;
}

const MODES = { en: modesEn, fr: modesFr, it: modesIt, es: modesEs, id: modesId, fil: modesFil, th: modesTh, pt: modesPt, ru: modesRu } satisfies Record<Locale, unknown>;
export function modes(locale: Locale): GameMode[] {
  return MODES[locale] as unknown as GameMode[];
}
export function modeBySlug(locale: Locale, slug: string): GameMode | undefined {
  return modes(locale).find((m) => m.slug === slug);
}
export const modesSlugs = (modesFr as unknown as GameMode[]).map((m) => m.slug);

/** Hand-written stories replace the machine translation key by key (`lore-overrides.ts`). */
const STORIES = { en: storiesEn, fr: storiesFr, it: storiesIt, es: storiesEs, id: storiesId, fil: storiesFil, th: storiesTh, pt: storiesPt, ru: storiesRu } satisfies Record<Locale, unknown>;
const storiesByLocale = new Map<Locale, Record<string, HeroStory>>();
export function stories(locale: Locale): Record<string, HeroStory> {
  let list = storiesByLocale.get(locale);
  if (!list) {
    list = applyOverrides(STORIES[locale] as unknown as Record<string, HeroStory>, readOverrides(overridesFolder(locale)));
    storiesByLocale.set(locale, list);
  }
  return list;
}

/** Official artwork of each released catalogue skin, without collaboration skins nor altered copies. */
const illustrationsSynced = generatedVisuals.illustrations as unknown as Record<string, Record<string, string>>;
const visualFiles = visualSources as unknown as Record<string, VisualSource>;
const sourceOf = (path: string) => visualFiles[`public${path}`];
const sortedIllustrations = allHeroes.map(
  (h) => [h.slug, sortIllustrations(illustrationsSynced[h.slug], skinsByHero[h.slug] ?? [], Date.now(), sourceOf)] as const,
);
export const illustrations: Record<string, Record<string, string>> = Object.fromEntries(
  sortedIllustrations.map(([slug, s]) => [slug, s.final] as const).filter(([, byName]) => Object.keys(byName).length > 0),
);
export const loneIllustrations: Record<string, LoneArtwork[]> = Object.fromEntries(
  sortedIllustrations.map(([slug, s]) => [slug, s.lone] as const).filter(([, lone]) => lone.length > 0),
);

const ITEMS = { en: itemsEn, fr: itemsFr, it: itemsIt, es: itemsEs, id: itemsId, fil: itemsFil, th: itemsTh, pt: itemsPt, ru: itemsRu } satisfies Record<Locale, unknown>;
export function itemsFor(locale: Locale): GeneratedItem[] {
  return ITEMS[locale] as unknown as GeneratedItem[];
}
/** A removed item keeps its page (`itemsFor`) but is no longer offered. */
export function currentItemsFor(locale: Locale): GeneratedItem[] {
  return itemsFor(locale).filter((o) => !o.removed);
}
export const countItems = currentItemsFor("en").length;

const TIER_NOTES = {
  en: tierNotesEn,
  fr: tierNotesFr,
  it: tierNotesIt,
  es: tierNotesEs,
  id: tierNotesId,
  fil: tierNotesFil,
  th: tierNotesTh,
  pt: tierNotesPt,
  ru: tierNotesRu,
} satisfies Record<Locale, unknown>;
export function tierNotes(locale: Locale): Record<string, string> {
  return TIER_NOTES[locale] as Record<string, string>;
}

interface AnalysisText {
  summary: string;
  analysis: string;
  skills: string[];
  strengths: string[];
  weaknesses: string[];
  builds: { name: string; context: string }[];
}
const ANALYSES = {
  en: analysesEn,
  it: analysesIt,
  es: analysesEs,
  id: analysesId,
  fil: analysesFil,
  th: analysesTh,
  pt: analysesPt,
  ru: analysesRu,
} satisfies Record<Exclude<Locale, "fr">, unknown>;

/** Translations overlay the French source; what the last run has not reached stays in French rather than misalign. */
export function analysisFor(analysis: HeroAnalysis | null, locale: Locale): HeroAnalysis | null {
  if (!analysis || locale === "fr") return analysis;
  const text = (ANALYSES[locale] as Record<string, Partial<AnalysisText>>)[analysis.slug];
  if (!text) return analysis;
  const list = (source: string[], translated: string[] | undefined) =>
    translated?.length === source.length ? translated : source;
  const skillsText = text.skills?.length === analysis.skills.length ? text.skills : null;
  const buildsText = text.builds?.length === analysis.builds.length ? text.builds : null;
  return {
    ...analysis,
    summary: text.summary || analysis.summary,
    analysis: text.analysis || analysis.analysis,
    skills: analysis.skills.map((c, i) => ({ ...c, description: skillsText?.[i] || c.description })),
    strengths: list(analysis.strengths, text.strengths),
    weaknesses: list(analysis.weaknesses, text.weaknesses),
    builds: analysis.builds.map((b, i) => ({
      ...b,
      name: buildsText?.[i]?.name || b.name,
      context: buildsText?.[i]?.context || b.context,
    })),
  };
}

export const patches = generatedPatches.list as unknown as Patch[];
export const sync = generatedSync as unknown as SyncInfo;

export const heroAnalyses = allHeroes.filter((h) => h.analysis !== null);

export const countSkins = allHeroes.reduce((n, h) => n + h.skins.length, 0);

const ORDER_CATEGORIES = [
  "Attack",
  "Magic",
  "Defense",
  "Movement",
  "Jungling",
  "Roaming",
  "Attack & Magic",
  "Attack, Magic & Defense",
];

export const categoriesItems = [...new Set((itemsEn as unknown as GeneratedItem[]).map((o) => o.category))].sort(
  (a, b) => {
    const ia = ORDER_CATEGORIES.indexOf(a);
    const ib = ORDER_CATEGORIES.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  },
);

