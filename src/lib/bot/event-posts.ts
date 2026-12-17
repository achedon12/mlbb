/** In-game events the data dates, one post per start day. No source dates every event: an unknown end stays unknown. */

export const EVENT_KINDS = ["starlight", "collector", "draw", "event"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export interface EventSkinRef {
  hero: string;
  heroName: string;
  name: string;
}

export interface GameEvent {
  /** Stable across runs and data refreshes: what was posted is never posted again. */
  id: string;
  kind: EventKind;
  name: string;
  /** YYYY-MM when only the month is known. */
  start: string;
  end: string | null;
  skins: EventSkinRef[];
  image: string | null;
  patch: string | null;
}

export interface MonthSkin {
  hero: string;
  name: string;
  series: string | null;
  release: string | null;
  image: string | null;
}

export interface MonthInput {
  month: string;
  starlight: MonthSkin[];
  collector: MonthSkin[];
  event: MonthSkin[];
}

export interface PatchEventInput {
  name: string;
  start: string;
  end: string;
  patch: string;
}

export const EVENT_GRACE_DAYS = 2;
export const MAX_EVENT_POSTS = 3;
export const MAX_EVENTS_PER_POST = 6;
export const MAX_EVENT_SKINS = 6;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Shop categories (rarities, passes, tournament skins), not events, though their skins also have no fixed price. */
const NOT_AN_EVENT = /^(?:basic|normal|common|elite|special|epic|legend|deluxe|exquisite|exceptional|mythic|limited|mpl|msc|m\d+|create|champion|finals mvp|s\d+)\b/i;
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const lastDay = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
const nameKey = (s: string) => slug(s).replace(/-/g, "");

export const startDay = (e: Pick<GameEvent, "start">) => (e.start.length === 7 ? `${e.start}-01` : e.start);

export function gameEvents(o: {
  months: readonly MonthInput[];
  patchEvents: readonly PatchEventInput[];
  heroName: (slug: string) => string;
}): GameEvent[] {
  const ref = (s: MonthSkin): EventSkinRef => ({ hero: s.hero, heroName: o.heroName(s.hero), name: s.name });
  const out: GameEvent[] = [];
  const draws = new Map<string, GameEvent>();

  for (const m of o.months) {
    if (m.starlight.length) {
      out.push({
        id: `starlight:${m.month}`,
        kind: "starlight",
        name: "StarLight",
        start: `${m.month}-01`,
        end: lastDay(m.month),
        skins: m.starlight.map(ref),
        image: m.starlight.find((s) => s.image)?.image ?? null,
        patch: null,
      });
    }
    if (m.collector.length) {
      const days = m.collector.map((s) => s.release ?? "").filter((r) => DAY.test(r) && r.startsWith(m.month));
      out.push({
        id: `collector:${m.month}`,
        kind: "collector",
        name: "Collector",
        start: days.sort()[0] ?? m.month,
        end: null,
        skins: m.collector.map(ref),
        image: m.collector.find((s) => s.image)?.image ?? null,
        patch: null,
      });
    }
    for (const s of m.event) {
      if (!s.series || NOT_AN_EVENT.test(s.series) || !s.release || !DAY.test(s.release)) continue;
      const id = `draw:${slug(s.series)}:${s.release}`;
      let e = draws.get(id);
      if (!e) {
        e = { id, kind: "draw", name: s.series, start: s.release, end: null, skins: [], image: null, patch: null };
        draws.set(id, e);
      }
      e.skins.push(ref(s));
      e.image ??= s.image;
    }
  }

  // A notes event that is a module draw (same day, name contained) is one event: notes' name and end, module's skins.
  for (const p of o.patchEvents) {
    const draw = [...draws.values()].find((d) => d.start === p.start && nameKey(p.name).includes(nameKey(d.name)));
    if (draw) {
      Object.assign(draw, { name: p.name, end: p.end, patch: p.patch });
      continue;
    }
    out.push({ id: `patch:${slug(p.name)}:${p.start}`, kind: "event", name: p.name, start: p.start, end: p.end, skins: [], image: null, patch: p.patch });
  }
  const order = (e: GameEvent) => EVENT_KINDS.indexOf(e.kind);
  return [...out, ...draws.values()].sort((a, b) => startDay(a).localeCompare(startDay(b)) || order(a) - order(b) || a.id.localeCompare(b.id));
}

/**
 * An event that started before the grace window is never posted, so a deployment never posts the month's past
 * events.
 */
export function isFresh(e: Pick<GameEvent, "start" | "end">, today: string): boolean {
  const day = startDay(e);
  return day <= today && day >= shift(today, -EVENT_GRACE_DAYS) && (!e.end || e.end >= today);
}

/** Keys must stay under 120 characters. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

export interface EventCandidate {
  type: "events";
  key: string;
  payload: Record<string, unknown>;
}

/**
 * Events starting the same day make one post. `month` and `url` stay in the payload for older bots that only
 * know the monthly post.
 */
export function eventCandidates(events: readonly GameEvent[], today: string, monthPages: ReadonlySet<string>): EventCandidate[] {
  const byDay = new Map<string, GameEvent[]>();
  for (const e of events) {
    if (!isFresh(e, today)) continue;
    const day = startDay(e);
    byDay.set(day, [...(byDay.get(day) ?? []), e]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, MAX_EVENT_POSTS)
    .map(([day, list]) => eventCandidate(day, list.slice(0, MAX_EVENTS_PER_POST), monthPages));
}

function eventCandidate(day: string, list: readonly GameEvent[], monthPages: ReadonlySet<string>): EventCandidate {
  const month = day.slice(0, 7);
  return {
    type: "events",
    key: `${day}:${hash(list.map((e) => e.id).join("+"))}`,
    payload: {
      month,
      day,
      url: monthPages.has(month) ? `/events/${month}` : "/events",
      image: list.find((e) => e.image)?.image ?? null,
      events: list.map((e) => ({
        id: e.id,
        kind: e.kind,
        name: e.name,
        start: e.start,
        end: e.end,
        skins: e.skins.slice(0, MAX_EVENT_SKINS),
        more: Math.max(0, e.skins.length - MAX_EVENT_SKINS),
        ...(e.patch ? { patch: e.patch } : {}),
      })),
    },
  };
}

export function announcedEventIds(payloads: readonly unknown[]): Set<string> {
  const ids = new Set<string>();
  for (const p of payloads) {
    const events = (p as { events?: unknown } | null)?.events;
    if (!Array.isArray(events)) continue;
    for (const e of events) if (typeof (e as { id?: unknown })?.id === "string") ids.add((e as { id: string }).id);
  }
  return ids;
}
