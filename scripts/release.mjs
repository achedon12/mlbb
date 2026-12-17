/**
 * What counts as released. The wiki documents heroes and skins weeks ahead of launch; the site describes
 * the live game only. Shared by the sync and `src/lib/data.ts` (for data written by an older sync).
 */

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

/** Start (UTC) of the day, month or year a date names; null for "TBA", "202X" or empty. */
export function releaseStart(text) {
  if (text == null) return null;
  // Wiki links keep their label: "[[Patch Notes/1.4.66|16 March 2020]]".
  const s = String(text)
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .trim()
    .toLowerCase();
  if (!s) return null;

  let m = s.match(/\b(\d{4})-(\d{2})(?:-(\d{2}))?\b/);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, m[3] ? Number(m[3]) : 1);

  m = s.match(/\b(\d{1,2})\s+([a-z]+)\.?,?\s+(\d{4})\b/);
  if (m && MONTHS[m[2]]) return Date.UTC(Number(m[3]), MONTHS[m[2]] - 1, Number(m[1]));

  m = s.match(/\b([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})\b/);
  if (m && MONTHS[m[1]]) return Date.UTC(Number(m[3]), MONTHS[m[1]] - 1, Number(m[2]));

  m = s.match(/\b([a-z]+)\.?,?\s+(\d{4})\b/);
  if (m && MONTHS[m[1]]) return Date.UTC(Number(m[2]), MONTHS[m[1]] - 1, 1);

  // A year alone, but not "202X" (no digit may follow).
  m = s.match(/\b(\d{4})\b(?![x\d])/);
  if (m) return Date.UTC(Number(m[1]), 0, 1);

  return null;
}

/** "past" once the named period has started, "future" before, "unknown" without a date. */
export function releaseState(text, now = Date.now()) {
  const start = releaseStart(text);
  if (start == null) return "unknown";
  return start <= now ? "past" : "future";
}

/** Markers of content that is not in the live game. */
const NOT_LIVE = /\b(upcoming|unreleased|tba|tbd|leak(?:ed|s)?|advanced? server|test server|coming soon)\b/i;

/** True when a field (availability, label) says the content is not live. */
export const markedNotLive = (value) => value != null && NOT_LIVE.test(String(value));

/**
 * `official`: slugs the game lists (API or Liquipedia); without it the date alone decides. A future date
 * always excludes; `unfinished` flags a `{{Unfinished}}` wiki page.
 */
export function isReleasedHero(hero, { official = null, now = Date.now(), unfinished = false } = {}) {
  const state = releaseState(hero.release, now);
  if (state === "future") return false;
  if (official) return official.has(hero.slug);
  return state === "past" && !unfinished;
}

/** Uses the sync's `released` flag; older catalogues are judged on their dates. */
export function isListedHero(hero, now = Date.now()) {
  if (typeof hero.released === "boolean") return hero.released;
  return isReleasedHero(hero, { now });
}

/** Uses the sync's `released` flag, else the module's date and "Upcoming"-like marks (older data). */
export function isReleasedSkin(skin, now = Date.now()) {
  if (typeof skin.released === "boolean") return skin.released;
  if (markedNotLive(skin.availability) || markedNotLive(skin.label)) return false;
  return releaseState(skin.release, now) === "past";
}

/** "YYYY-MM" of a date precise to the month at least, or null. */
function monthOf(text) {
  const m = String(text ?? "").match(/\b(\d{4})-(\d{2})\b/);
  return m ? `${m[1]}-${m[2]}` : null;
}

/** "MM-DD" of a date precise to the day ("2025-12-18", "18 December 2025"), or null. */
function dayOf(text) {
  const s = String(text ?? "").trim();
  if (!/\d{4}-\d{2}-\d{2}|\b\d{1,2}\s+[a-z]+\.?,?\s+\d{4}|\b[a-z]+\.?\s+\d{1,2},?\s+\d{4}/i.test(s)) return null;
  const start = releaseStart(s);
  return start == null ? null : new Date(start).toISOString().slice(5, 10);
}

/**
 * Sync-side verdict on a skin from every source (`confirmed` by Liquipedia, monthly `month`, `base` skin,
 * `heroRelease`). A started monthly date overrides the module's (reviewed monthly, unlike the module). A
 * future date on a skin shown as out is wrong: if it matches the hero's release day in another year the
 * year is a typo and the release date is used, else no date. `dateFix` gives the reason for a replaced date.
 */
export function skinRelease(
  skin,
  { confirmed = false, month = null, base = false, heroRelease = null, now = Date.now() } = {},
) {
  const own = releaseState(skin.release, now);
  const monthState = month ? releaseState(month, now) : "unknown";
  let release = skin.release ?? null;
  let dateFix = null;
  if (monthState !== "unknown" && (own === "unknown" || monthOf(skin.release) !== month)) {
    if (own !== "unknown") dateFix = "series month";
    release = month;
  }

  if (monthState === "future") return { release, released: false, dateFix };
  const out = confirmed || base || monthState === "past";
  if (out && releaseState(release, now) === "future") {
    // monthState is "unknown" here: a started month would have replaced the date.
    const day = dayOf(release);
    const typo = day && day === dayOf(heroRelease) && releaseState(heroRelease, now) === "past";
    release = typo ? new Date(releaseStart(heroRelease)).toISOString().slice(0, 10) : null;
    dateFix = typo ? "year typo" : "future date";
  }
  if (out) return { release, released: true, dateFix };
  if (markedNotLive(skin.availability) || markedNotLive(skin.label)) return { release, released: false, dateFix };
  return { release, released: own === "past", dateFix };
}
