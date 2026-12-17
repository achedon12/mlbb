import { readRelease, type SkinCatalog } from "./skin-catalog";

/** No data here: the join with the wiki files lives in `events-server`. */

/** Read from the skin module's own fields only. Display order. */
export const OBTAIN_MODES = ["starlight", "collector", "event", "shop", "pass"] as const;
export type ObtainMode = (typeof OBTAIN_MODES)[number];
export type OtherMode = Exclude<ObtainMode, "starlight" | "collector">;
export const OTHER_MODES: readonly OtherMode[] = ["event", "shop", "pass"];

const PASS = /\b(?:pass|season|recharge)\b/i;

export function obtainMode(s: Pick<SkinCatalog, "series" | "acquisition" | "price">): ObtainMode {
  const series = s.series?.toLowerCase() ?? "";
  const obtain = s.acquisition ?? "";
  // The label is sometimes missing, the "2025/05 StarLight Member" text is not.
  if (series === "starlight" || /starlight member/i.test(obtain)) return "starlight";
  if (series === "collector") return "collector";
  if (PASS.test(obtain) || /^s\d+$/.test(series)) return "pass";
  if (s.price.dm || s.price.bp || s.price.ticket || s.price.hf) return "shop";
  return "event";
}

const MONTH_FORMAT = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const isMonth = (m: string) => MONTH_FORMAT.test(m);

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Null when the wiki only gives the year. */
export function monthOfRelease(release: string | null | undefined): string | null {
  const d = readRelease(release);
  return d?.month ? `${d.year}-${String(d.month).padStart(2, "0")}` : null;
}

export type MonthStatus = "past" | "current" | "announced";
export function monthStatus(month: string, reference: string): MonthStatus {
  const current = reference.slice(0, 7);
  return month === current ? "current" : month > current ? "announced" : "past";
}

/** `notInCatalog`: known from the wiki lists only; `provisional`: its visual may still change. */
export interface EventSkin extends SkinCatalog {
  notInCatalog?: boolean;
  provisional?: boolean;
}

/** A listed skin of a past month without artwork is an older one the catalogue lacks, not a provisional one. */
export function isProvisionalSkin({
  month,
  reference,
  lone,
}: {
  month: string;
  reference: string;
  lone?: { provisional: boolean } | null;
}): boolean {
  return month > reference.slice(0, 7) || Boolean(lone?.provisional);
}

export interface ListEntry {
  mode: "starlight" | "collector";
  month: string;
  skin: EventSkin;
}

export interface EventMonth {
  month: string;
  starlight: EventSkin[];
  collector: EventSkin[];
  /** The wiki states explicitly that no Collector skin came out that month. */
  noCollector: boolean;
  others: Record<OtherMode, EventSkin[]>;
  total: number;
}

const skinKey = (s: Pick<SkinCatalog, "hero" | "id" | "name">) => `${s.hero}|${s.id || s.name}`;
const byDate = (a: SkinCatalog, b: SkinCatalog) =>
  (a.release ?? "").localeCompare(b.release ?? "") || a.name.localeCompare(b.name, "en");

/** A skin quoted by a monthly list takes the list's month: the lists follow releases closely, the module does not. */
export function buildMonths(o: {
  released: readonly SkinCatalog[];
  lists: readonly ListEntry[];
  noCollector: readonly string[];
}): EventMonth[] {
  const byMonth = new Map<string, EventMonth>();
  const block = (month: string) => {
    let m = byMonth.get(month);
    if (!m) {
      m = { month, starlight: [], collector: [], noCollector: false, others: { event: [], shop: [], pass: [] }, total: 0 };
      byMonth.set(month, m);
    }
    return m;
  };

  const listed = new Set<string>();
  for (const e of o.lists) {
    const key = skinKey(e.skin);
    // A rerun quoted twice: the first occurrence counts.
    if (listed.has(key)) continue;
    listed.add(key);
    block(e.month)[e.mode].push(e.skin);
  }
  for (const s of o.released) {
    const month = monthOfRelease(s.release);
    if (!month || listed.has(skinKey(s))) continue;
    const mode = obtainMode(s);
    const m = block(month);
    if (mode === "starlight" || mode === "collector") m[mode].push(s);
    else m.others[mode].push(s);
  }
  for (const month of o.noCollector) {
    const m = byMonth.get(month);
    if (m && m.collector.length === 0) m.noCollector = true;
  }

  return [...byMonth.values()]
    .map((m) => {
      m.starlight.sort(byDate);
      m.collector.sort(byDate);
      for (const mode of OTHER_MODES) m.others[mode].sort(byDate);
      m.total = m.starlight.length + m.collector.length + OTHER_MODES.reduce((n, k) => n + m.others[k].length, 0);
      return m;
    })
    .sort((a, b) => b.month.localeCompare(a.month));
}

export function neighbours(months: readonly string[], current: string): { previous: string | null; next: string | null } {
  const i = months.indexOf(current);
  if (i < 0) return { previous: null, next: null };
  return { previous: months[i + 1] ?? null, next: months[i - 1] ?? null };
}
