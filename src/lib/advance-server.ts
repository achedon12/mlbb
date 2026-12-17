import { compareVersions } from "@/lib/patch-version";
import advanceEn from "@/data/game/advance-server.json";
import advanceFr from "@/data/game/advance-server/fr.json";
import advanceIt from "@/data/game/advance-server/it.json";
import advanceEs from "@/data/game/advance-server/es.json";
import advanceId from "@/data/game/advance-server/id.json";
import advanceFil from "@/data/game/advance-server/fil.json";
import advanceTh from "@/data/game/advance-server/th.json";
import advancePt from "@/data/game/advance-server/pt.json";
import advanceRu from "@/data/game/advance-server/ru.json";
import type { Locale } from "@/i18n/config";
import type { AdjustmentType } from "./types";

/** English is the source; a version not translated yet keeps its English text rather than disappearing. */

export type ChangeDirection = "buff" | "nerf" | "adjust";
export type ChangeTag = "new" | "removed" | "rework" | "merge" | "fix" | "split";

export type AdvanceChange = { label: string | null; before: string; after: string } | { text: string };

export interface AdvanceChangeGroup {
  name: string | null;
  slot: string | null;
  type: ChangeDirection | null;
  tag: ChangeTag | null;
  generic: boolean;
  changes: AdvanceChange[];
}

export interface AdvanceEntry {
  name: string;
  slug: string | null;
  type: ChangeDirection | null;
  tag: ChangeTag | null;
  intro: string;
  sections: AdvanceChangeGroup[];
}

export interface AdvanceHeroChange extends AdvanceEntry {
  slug: string;
}

export type AdvanceLine = AdvanceChange & { level: number; type: ChangeDirection | null };

export type AdvanceCategory = "items" | "emblems" | "spells" | "system";

export interface AdvanceSection {
  category: AdvanceCategory;
  title: string;
  entries: AdvanceEntry[];
  lines: AdvanceLine[];
}

export interface AdvanceNewHero {
  title: string;
  slug: string | null;
  kind: "new" | "revamp";
}

export interface AdvanceVersion {
  version: string;
  title: string;
  url: string;
  date: string | null;
  dateSource: "notes" | "wiki" | null;
  summary: string | null;
  designerNotes: string[];
  newHeroes: AdvanceNewHero[];
  heroes: AdvanceHeroChange[];
  sections: AdvanceSection[];
  balance: Record<ChangeDirection, number>;
}

export interface AdvanceArchiveEntry {
  version: string;
  title: string;
  url: string;
}

interface AdvanceData {
  source: string;
  syncedAt: string;
  versions: AdvanceVersion[];
  archive: AdvanceArchiveEntry[];
}

const data = advanceEn as unknown as AdvanceData;
const TRANSLATIONS = { fr: advanceFr, it: advanceIt, es: advanceEs, id: advanceId, fil: advanceFil, th: advanceTh, pt: advancePt, ru: advanceRu } satisfies Record<
  Exclude<Locale, "en">,
  unknown
> as unknown as Record<
  Exclude<Locale, "en">,
  Record<string, AdvanceVersion>
>;

export { compareVersions };

/** Below the live patch, a test build's changes have shipped, been reworked or been dropped. */
export function isUnderTest(version: string, liveVersion: string): boolean {
  return compareVersions(version, liveVersion) > 0;
}

const sorted = [...data.versions].sort((a, b) => compareVersions(b.version, a.version));

export const advanceSource = data.source;
export const advanceSyncedAt = data.syncedAt;
export const advanceArchive = data.archive;
export const advanceVersionNumbers = sorted.map((v) => v.version);

const cache = new Map<Locale, AdvanceVersion[]>();

export function advanceVersions(locale: Locale): AdvanceVersion[] {
  if (locale === "en") return sorted;
  let list = cache.get(locale);
  if (!list) {
    const translated = TRANSLATIONS[locale];
    list = sorted.map((v) => translated[v.version] ?? v);
    cache.set(locale, list);
  }
  return list;
}

export function advanceVersion(locale: Locale, version: string): AdvanceVersion | undefined {
  return advanceVersions(locale).find((v) => v.version === version);
}

export function isTranslated(locale: Locale, version: string): boolean {
  return locale !== "en" && version in TRANSLATIONS[locale];
}

export const LIVE_TYPE: Record<ChangeDirection, AdjustmentType> = {
  buff: "buff",
  nerf: "nerf",
  adjust: "adjust",
};

export interface UpcomingForHero {
  version: string;
  date: string | null;
  dateSource: AdvanceVersion["dateSource"];
  url: string;
  changes: AdvanceHeroChange[];
  announcements: AdvanceNewHero[];
}

export function upcomingForHero(
  versions: AdvanceVersion[],
  slug: string,
  liveVersion: string,
): UpcomingForHero[] {
  return versions
    .filter((v) => isUnderTest(v.version, liveVersion))
    .map((v) => ({
      version: v.version,
      date: v.date,
      dateSource: v.dateSource,
      url: v.url,
      changes: v.heroes.filter((h) => h.slug === slug),
      announcements: v.newHeroes.filter((n) => n.slug === slug),
    }))
    .filter((u) => u.changes.length > 0 || u.announcements.length > 0);
}
