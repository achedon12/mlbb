/**
 * One tournament edition, from its Liquipedia pages to the entry written in
 * `src/data/game/esports.json`. Shared by the daily sync (`esports.mjs`, every
 * covered edition, from GitHub Actions) and the site's live refresh
 * (`src/lib/esports-live/`, the running tournament only, from the site
 * container): both read the same pages the same way, so a page shows the
 * same thing whichever of the two read it last.
 *
 * The requests go through a client with the shape of `liquipedia.mjs` (`api`,
 * `chunks`), passed in: the tests give a fake one.
 */
import { buildTournament, STAGE_ORDER, stageKey, teamKey } from "./esports-analysis.mjs";
import { pageUrl } from "./liquipedia.mjs";

/** Liquipedia's hero alias table ("guin", "yss"). */
export const HERO_MODULE = "Module:HeroNames";
/** Latest matches whose drafts are kept, per tournament. */
export const DRAFTS = 10;

/**
 * Tracked series. Each edition points to the next one in its infobox
 * (`next=`): from these seeds, the sync finds the season that starts on its
 * own, without touching this list. Adding a league takes one line.
 */
export const SERIES = [
  { id: "m", pattern: /^M(\d+) World Championship$/, slug: (n) => `m${n}-world-championship`, short: (n) => `M${n}`, seed: "M7 World Championship" },
  { id: "msc", pattern: /^MSC\/(\d{4})$/, slug: (n) => `msc-${n}`, short: (n) => `MSC ${n}`, seed: "MSC/2026" },
  { id: "mpl-id", region: "id", pattern: /^MPL\/Indonesia\/Season (\d+)$/, slug: (n) => `mpl-id-season-${n}`, short: (n) => `MPL ID S${n}`, seed: "MPL/Indonesia/Season 18" },
  { id: "mpl-ph", region: "ph", pattern: /^MPL\/Philippines\/Season (\d+)$/, slug: (n) => `mpl-ph-season-${n}`, short: (n) => `MPL PH S${n}`, seed: "MPL/Philippines/Season 18" },
  { id: "mpl-my", region: "my", pattern: /^MPL\/Malaysia\/Season (\d+)$/, slug: (n) => `mpl-my-season-${n}`, short: (n) => `MPL MY S${n}`, seed: "MPL/Malaysia/Season 18" },
];

/** The series of a main page title, with the edition's number; `null` for any other page. */
export function seriesOf(title) {
  for (const s of SERIES) {
    const m = s.pattern.exec(title);
    if (m) return { series: s, number: Number(m[1]) };
  }
  return null;
}

/** Position of a tournament in the published list: series order, newest edition first. */
export const seriesIndex = (t) => SERIES.findIndex((s) => s.slug(t.number) === t.slug);

/** Every page under a title ("M8 World Championship/…"), one listing request per hundred. */
export async function subpages(client, page) {
  const list = [];
  let next;
  do {
    const res = await client.api({ action: "query", list: "allpages", apprefix: `${page}/`, aplimit: "100", ...(next ? { apcontinue: next } : {}) });
    list.push(...res.query.allpages.map((p) => p.title));
    next = res.continue?.apcontinue;
  } while (next);
  return list;
}

/** The stage subpages among an edition's subpages, in playing order. */
export function stagePages(title, list) {
  return list
    .map((t) => ({ page: t, name: t.slice(title.length + 1) }))
    .filter((p) => !p.name.includes("/") && stageKey(p.name))
    .map((p) => ({ ...p, key: stageKey(p.name) }))
    .sort((a, b) => STAGE_ORDER.indexOf(a.key) - STAGE_ORDER.indexOf(b.key));
}

/** Every team name an analyzed page writes, as resolution keys. */
export function teamKeys(analyses) {
  const keys = new Set();
  for (const a of analyses) {
    for (const t of a.tables) for (const team of t.teams) keys.add(teamKey(team.name));
    for (const c of a.containers) for (const m of c.matches) for (const team of m.teams) if (team) keys.add(teamKey(team));
    for (const t of a.participants) keys.add(teamKey(t.team));
  }
  return keys;
}

/**
 * Official team names: pages write "rrq", "srg.og" or "ae", aliases that
 * Liquipedia resolves through an extension with no readable page. A single
 * `{{TeamPage|…}}` render for every alias not known yet, written into
 * `teams` (alias → name), which the caller keeps.
 */
export async function resolveTeams(client, keys, teams, warn = console.warn) {
  const unknown = [...keys].filter((k) => !(k in teams));
  for (const batch of client.chunks(unknown, 50)) {
    const text = batch.map((k) => `{{TeamPage|1=${k}}}`).join("\n");
    const res = await client.api({ action: "expandtemplates", prop: "wikitext", text }, { render: true });
    const lines = res.expandtemplates.wikitext.split("\n");
    if (lines.length !== batch.length) {
      warn("  inconsistent team resolution, names kept as they are");
      continue;
    }
    batch.forEach((k, i) => {
      const name = lines[i].trim();
      teams[k] = name && !/[[\]{}<>|]/.test(name) ? name : k;
    });
  }
  return unknown.length;
}

/**
 * An edition's entry, as `esports.json` lists it.
 *
 * - `edition`: `{ page: { title, timestamp, analysis }, series, number, current }`;
 * - `stages`: its stage subpages (`stagePages`);
 * - `read`: analyzed pages by title (`{ title, timestamp, analysis }`, or
 *   null for a page that could not be read);
 * - `names`: `{ teamName, resolve, lookup }`.
 *
 * Also returns the stages as `buildLineups` takes them and the rosters the
 * pages list, for the player pages.
 */
export function assembleEdition(edition, stages, read, { teamName, resolve, lookup, drafts = DRAFTS }) {
  const info = edition.page.analysis.infobox;
  const built = stages
    .map((s) => ({ title: s.name, key: s.key, page: s.page, analysis: read.get(s.page)?.analysis }))
    .filter((s) => s.analysis);
  // A main page that carries matches itself counts as a stage.
  if (edition.page.analysis.containers.length) built.unshift({ title: null, key: "mainEvent", page: edition.page.title, analysis: edition.page.analysis });
  const sources = [edition.page, ...built.map((s) => read.get(s.page)).filter(Boolean)]
    .filter((p, i, all) => all.findIndex((x) => x.title === p.title) === i)
    .map((p) => ({ title: p.title, url: pageUrl(p.title), revision: p.timestamp }));
  const participants = [edition.page.analysis, ...built.map((s) => s.analysis)].flatMap((a) => a.participants);
  const s = edition.series;
  const tournament = {
    slug: s.slug(edition.number),
    series: s.id.startsWith("mpl") ? "mpl" : s.id,
    ...(s.region ? { region: s.region } : {}),
    number: edition.number,
    current: edition.current,
    page: edition.page.title,
    name: info.name ?? edition.page.title,
    shortName: s.short(edition.number),
    startDate: info.startDate,
    endDate: info.endDate,
    prizePool: info.prizePool,
    teamCount: info.teamCount,
    city: info.city,
    country: info.country,
    patch: info.patch,
    endPatch: info.endPatch,
    sources,
    ...buildTournament(built, { resolve, lookup, teamName, drafts }),
  };
  return { tournament, stages: built, participants };
}

/** Date of the most recent source page of a tournament, ISO; `null` without any. */
export const sourceDate = (t) => t.sources.map((s) => s.revision).sort().at(-1) ?? null;
