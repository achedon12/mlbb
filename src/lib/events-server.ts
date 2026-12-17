import eventsData from "@/data/game/events.json";
import { catalogSkins, dateReference, releasedSkins } from "./skin-catalog-server";
import { heroesBySlug } from "./data";
import { buildMonths, isMonth, isProvisionalSkin, monthOfRelease, type EventMonth, type EventSkin, type ListEntry } from "./events";
import { anchorsGallery, heroGallery } from "./hero-skins";
import { normalizeNameSkin } from "./utils";

type WikiList = "starlight" | "collector";

interface RawEntry {
  month: string;
  none?: boolean;
  heroName?: string;
  skin?: string;
  id?: string | null;
  hero?: string | null;
}

export interface ListSource {
  title: string;
  url: string;
  revision: number;
  modified: string;
}

export interface PatchEvent {
  name: string;
  start: string;
  end: string;
  patch: string;
  text: string;
}

interface EventsFile {
  updated: string;
  sources: Record<WikiList, ListSource>;
  starlight: RawEntry[];
  collector: RawEntry[];
  /** Absent from a file written before the script read the patch notes. */
  patchEvents?: PatchEvent[];
}

const data = eventsData as unknown as EventsFile;

export const eventSources = data.sources;
/** Judged against the data date, not the build date. */
export const referenceDate = dateReference;

const SERIES: Record<WikiList, string> = { starlight: "StarLight", collector: "Collector" };

/** Falls back to the hero's lone illustration, without rarity or price, when the catalogue lacks it. */
function resolve(e: RawEntry, list: WikiList): EventSkin | null {
  if (!e.hero || !e.skin) return null;
  const hero = heroesBySlug.get(e.hero);
  if (!hero) return null;
  const name = normalizeNameSkin(e.skin);
  const known = catalogSkins().skins.find(
    (s) => s.hero === e.hero && ((e.id && s.id === e.id) || normalizeNameSkin(s.name) === name),
  );
  if (known) {
    return {
      ...known,
      series: known.series ?? SERIES[list],
      release: monthOfRelease(known.release) === e.month ? known.release : e.month,
      // "2025/XX StarLight Member": the module did not know the month yet, the list does.
      acquisition: /\/XX\b/i.test(known.acquisition ?? "") ? null : known.acquisition,
    };
  }
  const gallery = heroGallery(hero);
  const i = gallery.others.findIndex((a) => normalizeNameSkin(a.name) === name);
  const lone = i >= 0 ? gallery.others[i] : null;
  return {
    id: e.id ?? "",
    name: e.skin,
    hero: e.hero,
    rarity: 0,
    series: SERIES[list],
    release: e.month,
    availability: null,
    price: {},
    acquisition: null,
    image: lone?.illustration ?? null,
    anchor: i >= 0 ? anchorsGallery(gallery)[gallery.skins.length + i] : "",
    notInCatalog: true,
    provisional: isProvisionalSkin({ month: e.month, reference: dateReference, lone }),
  };
}

let cache: EventMonth[] | null = null;

/** An upcoming month is only there when a list announces it. */
export function eventMonths(): EventMonth[] {
  if (cache) return cache;
  const lists: ListEntry[] = [];
  for (const list of ["starlight", "collector"] as const) {
    for (const e of data[list]) {
      const skin = e.none ? null : resolve(e, list);
      if (skin) lists.push({ mode: list, month: e.month, skin });
    }
  }
  cache = buildMonths({
    released: releasedSkins(),
    lists,
    noCollector: data.collector.filter((e) => e.none).map((e) => e.month),
  });
  return cache;
}

export const patchEvents = (): PatchEvent[] => data.patchEvents ?? [];

export const monthKeys = () => eventMonths().map((m) => m.month);

export function monthByKey(key: string): EventMonth | null {
  return isMonth(key) ? (eventMonths().find((m) => m.month === key) ?? null) : null;
}

/** "No Collector" statements included. */
export function sourcesForMonth(month: string): ListSource[] {
  return (["starlight", "collector"] as const)
    .filter((l) => data[l].some((e) => e.month === month))
    .map((l) => eventSources[l]);
}
