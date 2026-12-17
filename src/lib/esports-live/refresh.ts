import { analyzePage, createHeroResolver, readAliasTable, teamKey } from "../../../scripts/esports-analysis.mjs";
import { assembleEdition, HERO_MODULE, resolveTeams, seriesOf, sourceDate, stagePages, subpages, teamKeys } from "../../../scripts/esports-edition.mjs";
import type { Tournament } from "@/lib/esports";

/**
 * One live read of a running tournament from Liquipedia, through the same
 * code as the daily sync (`scripts/esports-edition.mjs`).
 *
 * A read asks, in one request, the latest revision of the main page, of its
 * stage pages and of the hero alias table, then downloads only the pages
 * that changed (ten per request). The stage list is listed again twice a
 * day; team aliases never met before are resolved in one render. On a
 * quiet read: one request.
 *
 * The client is `scripts/liquipedia.mjs` in production (User-Agent, gzip, one
 * request at a time, its spacing, its back-off), a fake in the tests.
 */

export interface LiquipediaClient {
  api: (parameters: Record<string, string>, options?: { render?: boolean }) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  chunks: <T>(list: T[], size: number) => T[][];
  revisions: (titles: string[]) => Promise<Map<string, { title: string; revid: number; timestamp: string } | null>>;
  contents: (titles: string[]) => Promise<Map<string, { revid: number; timestamp: string; text: string }>>;
}

/** What a tournament's live read keeps between two reads. */
export interface LiveCache {
  /** Analysis version: a newer site reads every page again. */
  version?: number;
  pages?: Record<string, { revid: number; timestamp: string; analysis: unknown }>;
  subpages?: { list: string[]; fetchedAt: string };
  teams?: Record<string, string>;
  heroNames?: { revid: number; table: Record<string, string> };
}

/** Bump with `ANALYSIS_VERSION` of `scripts/esports.mjs`. */
export const LIVE_ANALYSIS_VERSION = 3;
/** The stage list is read again after this. */
const SUBPAGES_EVERY_MS = 12 * 3_600_000;

export interface ReadResult {
  tournament: Tournament;
  cache: LiveCache;
  /** Whether a source page changed since the last read (else `tournament` is rebuilt from the cache alone). */
  changed: boolean;
  requests: number;
}

/**
 * Reads `base` (the published entry) again. `heroes`: the site's hero list
 * (`heroes.json`), to name the drafted heroes the way the sync does.
 * Throws when Liquipedia does not answer: the caller backs off.
 */
export async function readTournament(
  client: LiquipediaClient,
  base: Pick<Tournament, "page" | "current">,
  previous: LiveCache,
  heroes: { slug: string; name: string }[],
  now = new Date(),
): Promise<ReadResult> {
  let requests = 0;
  const counted: LiquipediaClient = {
    ...client,
    api: (p, o) => {
      requests += 1;
      return client.api(p, o);
    },
    revisions: async (titles) => {
      requests += Math.ceil(new Set(titles).size / 50);
      return client.revisions(titles);
    },
    contents: async (titles) => {
      requests += Math.ceil(titles.length / 10);
      return client.contents(titles);
    },
  };
  const fresh = previous.version === LIVE_ANALYSIS_VERSION;
  const cache: Required<LiveCache> = {
    version: LIVE_ANALYSIS_VERSION,
    pages: fresh ? { ...(previous.pages ?? {}) } : {},
    subpages: previous.subpages ?? { list: [], fetchedAt: new Date(0).toISOString() },
    teams: { ...(previous.teams ?? {}) },
    heroNames: previous.heroNames ?? { revid: 0, table: {} },
  };
  const title = base.page;
  const id = seriesOf(title);
  if (!id) throw new Error(`not a tracked edition: ${title}`);

  if (!cache.subpages.list.length || now.getTime() - Date.parse(cache.subpages.fetchedAt) > SUBPAGES_EVERY_MS) {
    cache.subpages = { list: await subpages(counted, title), fetchedAt: now.toISOString() };
  }
  const stages = stagePages(title, cache.subpages.list) as { page: string; name: string; key: string }[];

  // One request: every page's latest revision.
  const asked = [title, ...stages.map((s) => s.page), HERO_MODULE];
  const revs = await counted.revisions(asked);
  const toRead = [...new Set([...revs.values()].filter((r) => r && r.title !== HERO_MODULE && cache.pages[r.title]?.revid !== r.revid).map((r) => r!.title))];
  const heroModule = revs.get(HERO_MODULE);
  const moduleChanged = Boolean(heroModule && heroModule.revid !== cache.heroNames.revid);
  if (toRead.length || moduleChanged) {
    const read = await counted.contents([...toRead, ...(moduleChanged ? [heroModule!.title] : [])]);
    for (const [t, c] of read) {
      if (t === heroModule?.title) cache.heroNames = { revid: c.revid, table: readAliasTable(c.text) as Record<string, string> };
      else cache.pages[t] = { revid: c.revid, timestamp: c.timestamp, analysis: analyzePage(c.text) };
    }
  }
  // Pages no longer asked for (a stage page deleted or renamed) leave the cache.
  const wanted = new Set([...revs.values()].filter(Boolean).map((r) => r!.title));
  for (const t of Object.keys(cache.pages)) if (!wanted.has(t)) delete cache.pages[t];

  const page = (asked: string) => {
    const r = revs.get(asked);
    const c = r ? cache.pages[r.title] : undefined;
    return r && c ? { title: r.title, timestamp: c.timestamp, analysis: c.analysis } : null;
  };
  const main = page(title);
  if (!main || !(main.analysis as { infobox?: unknown }).infobox) throw new Error(`no infobox on ${title}`);
  const read = new Map(stages.map((s) => [s.page, page(s.page)]));

  const analyses = [main, ...read.values()].filter(Boolean).map((p) => p!.analysis);
  await resolveTeams(counted, teamKeys(analyses), cache.teams, () => undefined);
  const teamName = (raw: string) => cache.teams[teamKey(raw)] ?? raw;
  const { resolve, lookup } = createHeroResolver(cache.heroNames.table, heroes);
  const { tournament } = assembleEdition({ page: main, series: id.series, number: id.number, current: base.current }, stages, read, {
    teamName,
    resolve,
    lookup,
  });
  return { tournament: tournament as unknown as Tournament, cache, changed: toRead.length > 0 || moduleChanged, requests };
}

/** Most recent source revision of a read, as a date. */
export const sourceAtOf = (t: Tournament) => {
  const d = sourceDate(t);
  return d ? new Date(d) : null;
};
