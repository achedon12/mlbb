import { removeTags } from "./tags.mjs";
/** Pure computations of the measures sync, kept apart to be tested without network. */

const DAY = 86400000;
export const numberDay = (date) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY);
export const dateOfDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);
export const rounded = (v, decimals) =>
  typeof v === "number" ? Math.round(v * 10 ** decimals) / 10 ** decimals : null;

/** Monday of a day number's week: day 0, January 1st 1970, was a Thursday. */
const monday = (n) => n - ((((n + 3) % 7) + 7) % 7);

/** Series aligned on a shared start, one point every `step` days; a missing point stays null. */
export function dailyStreak(points, step = 1) {
  if (points.length === 0) return null;
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const first = numberDay(sorted[0].date);
  const n = (numberDay(sorted.at(-1).date) - first) / step + 1;
  const series = {
    start: sorted[0].date,
    winRate: Array(n).fill(null),
    banRate: Array(n).fill(null),
    pickRate: Array(n).fill(null),
  };
  for (const p of sorted) {
    const k = (numberDay(p.date) - first) / step;
    series.winRate[k] = p.winRate;
    series.banRate[k] = p.banRate;
    series.pickRate[k] = p.pickRate;
  }
  return series;
}

/** Inverse of dailyStreak: one point per measured day (or week). */
export function pointsOf(series, step = 1) {
  if (!series?.winRate) return [];
  const start = numberDay(series.start);
  return series.winRate.flatMap((v, k) =>
    v == null
      ? []
      : [{
          date: dateOfDay(start + k * step),
          winRate: v,
          banRate: series.banRate?.[k] ?? null,
          pickRate: series.pickRate?.[k] ?? null,
        }],
  );
}

/** Days kept at daily precision in the history; beyond that, one average per week. */
export const DAILY_DAYS = 90;

/** Precision of weekly averages, matching the game's measures. */
const DECIMALS = { winRate: 1, banRate: 1, pickRate: 2 };

function average(values, decimals) {
  const measured = values.filter((v) => typeof v === "number");
  return measured.length ? rounded(measured.reduce((a, b) => a + b, 0) / measured.length, decimals) : null;
}

/**
 * Last `days` days daily, older whole weeks (from Monday) as averages under `weeks`. An already compacted
 * week keeps its existing average: it carried more measures.
 */
export function compactHistory(points, weeksExisting = [], days = DAILY_DAYS) {
  if (points.length === 0) return null;
  const last = Math.max(...points.map((p) => numberDay(p.date)));
  const cutoff = monday(last - days + 1);
  const recent = points.filter((p) => numberDay(p.date) >= cutoff);

  const byWeek = new Map();
  for (const p of points) {
    const n = numberDay(p.date);
    if (n >= cutoff) continue;
    const key = dateOfDay(monday(n));
    byWeek.set(key, [...(byWeek.get(key) ?? []), p]);
  }
  const weeks = new Map(
    [...byWeek].map(([date, ps]) => [
      date,
      {
        date,
        winRate: average(ps.map((p) => p.winRate), DECIMALS.winRate),
        banRate: average(ps.map((p) => p.banRate), DECIMALS.banRate),
        pickRate: average(ps.map((p) => p.pickRate), DECIMALS.pickRate),
      },
    ]),
  );
  for (const s of weeksExisting) weeks.set(s.date, s);

  const series = dailyStreak(recent);
  const weekly = dailyStreak([...weeks.values()], 7);
  return weekly ? { ...series, weeks: weekly } : series;
}

/**
 * The API only goes back thirty days, so each sync appends here; weekly averages beyond DAILY_DAYS. A
 * known day takes the newest measure.
 */
export function mergeHistory(existing, trends, days = DAILY_DAYS) {
  const output = {};
  for (const slug of new Set([...Object.keys(existing), ...Object.keys(trends)])) {
    const byDate = new Map();
    for (const p of [...pointsOf(existing[slug]), ...pointsOf(trends[slug]?.all)]) byDate.set(p.date, p);
    const series = compactHistory([...byDate.values()], pointsOf(existing[slug]?.weeks, 7), days);
    if (series) output[slug] = series;
  }
  return output;
}

/** A rank the API failed to return keeps its previous measurement instead of 404ing its pages. */
export function keepMissingRanks(previous = {}, next = {}) {
  return { ...previous, ...next };
}

/**
 * The academy API sometimes serves only part of the roster: heroes it skipped keep their previous
 * measures instead of losing their builds and guides. Returns the merged table and the kept slugs.
 */
export function keepUnservedHeroes(previous = {}, next = {}) {
  const slugs = new Set([...Object.keys(previous), ...Object.keys(next)]);
  const merged = {};
  const kept = [];
  for (const slug of slugs) {
    if (slug in next) merged[slug] = next[slug];
    else {
      merged[slug] = previous[slug];
      kept.push(slug);
    }
  }
  return { merged, kept };
}

/** rank_level thresholds of guide authors on the scale of src/lib/ranks.ts (best rank reached). */
export const AUTHOR_BANDS = {
  all: [0, Infinity],
  epic: [76, 106],
  legend: [106, 136],
  mythic: [136, 161],
  honor: [161, 186],
  glory: [186, Infinity],
};

/** Most voted guide among authors of that rank, else a higher rank; null if none. */
export function chooseGuide(candidates, rank) {
  const [bottom, top] = AUTHOR_BANDS[rank];
  const byVotes = (a, b) => b.votes - a.votes || b.views - a.views;
  return (
    candidates.filter((g) => g.authorRank >= bottom && g.authorRank < top).sort(byVotes)[0] ??
    candidates.filter((g) => g.authorRank >= bottom).sort(byVotes)[0] ??
    null
  );
}

/**
 * Same buckets as a hero's duration curve. The API's under-10-minute buckets (surrenders, thin samples)
 * are dropped.
 */
export const BUCKETS_DUO = [
  ["min_win_rate10_12", 10],
  ["min_win_rate12_14", 12],
  ["min_win_rate14_16", 14],
  ["min_win_rate16_18", 16],
  ["min_win_rate18_20", 18],
  ["min_win_rate20", 20],
];

/**
 * Five best (`sub_hero`) and five worst (`sub_hero_last`) partners from `/heroes/{h}/compatibility`; an
 * empty bucket (exactly 0) is null. Null when the API knows no partner for this rank.
 */
export function duosOfRank(block, byId, slug, max = 10) {
  const phases = (a) => {
    const values = BUCKETS_DUO.map(([key]) => (typeof a[key] === "number" && a[key] > 0 ? rounded(a[key] * 100, 1) : null));
    return values.some((v) => v !== null) ? values : null;
  };
  const partners = (list) =>
    (Array.isArray(list) ? list : [])
      .map((a) => ({ a, slug: byId.get(a?.heroid) }))
      .filter(({ a, slug: s }) => s && s !== slug && typeof a.increase_win_rate === "number")
      .map(({ a, slug: s }) => {
        const p = phases(a);
        return { slug: s, advantage: Math.round(a.increase_win_rate * 1000) / 10, ...(p ? { phases: p } : {}) };
      });
  const best = partners(block?.sub_hero).filter((d) => d.advantage > 0).sort((a, b) => b.advantage - a.advantage);
  const worst = partners(block?.sub_hero_last).filter((d) => d.advantage < 0).sort((a, b) => a.advantage - b.advantage);
  if (best.length === 0 && worst.length === 0) return null;
  return {
    winRate: typeof block.main_hero_win_rate === "number" ? rounded(block.main_hero_win_rate * 100, 1) : null,
    best: best.slice(0, max),
    worst: worst.slice(0, max),
  };
}

/** A rank the API did not serve this time keeps its previous measure. */
export function mergeDuos(existing, incoming) {
  const output = {};
  for (const slug of new Set([...Object.keys(existing ?? {}), ...Object.keys(incoming ?? {})])) {
    output[slug] = { ...(existing?.[slug] ?? {}), ...(incoming?.[slug] ?? {}) };
  }
  return output;
}

/** duos.json: measurement window, then one hero per line, in slug order. */
export function serializeDuos(days, heroes) {
  const rows = Object.keys(heroes)
    .sort()
    .map((slug) => `    ${JSON.stringify(slug)}: ${JSON.stringify(heroes[slug])}`);
  return `{\n  "days": ${days},\n  "heroes": ${rows.length > 0 ? `{\n${rows.join(",\n")}\n  }` : "{}"}\n}\n`;
}

const normalizeName = (name) => String(name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ORDER_COMBOS = ["laning", "teamfight"];

/** "LANING COMBOS" → laning; null for an unknown title. */
const typeCombo = (title) => ORDER_COMBOS.find((t) => normalizeName(title).startsWith(t)) ?? null;

/** The API proxies icons through wsrv.nl, which `next/image` does not allow; the original CDN host is. */
export function withoutProxy(address) {
  try {
    const u = new URL(address);
    return u.hostname === "wsrv.nl" && u.searchParams.get("url") ? u.searchParams.get("url") : address;
  } catch {
    return address;
  }
}

/**
 * Skills arrive as game ids, named through the API sheet then mapped to the wiki name and local icon.
 * Transformed forms reuse a name under another id and keep the CDN icon; the basic attack's id is the
 * hero's followed by 00.
 */
export function heroCombos(records, skills, skillsSite, icons) {
  const namesSite = new Map(skillsSite.filter((c) => c?.name).map((c) => [normalizeName(c.name), c.name]));
  const byId = new Map(skills.map((s) => [s.id, s]));
  const firstId = new Map();
  for (const s of skills) if (!firstId.has(normalizeName(s.name))) firstId.set(normalizeName(s.name), s.id);

  const toSkill = (raw) => {
    const id = raw?.data?.skillid;
    const remote = raw?.data?.skillicon ? withoutProxy(String(raw.data.skillicon)) : null;
    const skill = byId.get(id);
    if (!skill) return id % 100 === 0 ? { name: null, icon: remote, basicAttack: true } : { name: null, icon: remote };
    const key = normalizeName(skill.name);
    const name = namesSite.get(key) ?? (skill.name || null);
    if (firstId.get(key) === id && name && icons[name]) return { name, icon: icons[name] };
    return { name, icon: remote ?? skill.icon ?? null };
  };

  const rank = (c) => (c.type ? ORDER_COMBOS.indexOf(c.type) : ORDER_COMBOS.length);
  return records
    .map((r) => r?.data)
    .filter((d) => d?.desc && Array.isArray(d.skill_id) && d.skill_id.length > 0)
    .map((d) => ({
      type: typeCombo(d.title),
      description: removeTags(d.desc).replace(/\s+/g, " ").trim(),
      skills: d.skill_id.map(toSkill),
    }))
    .sort((a, b) => rank(a) - rank(b));
}
