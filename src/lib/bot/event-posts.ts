/**
 * In-game events posted in the `events` channels: what the data dates, one
 * post per start day. Pure module: the months and the patch-notes events
 * come in as plain values (`announcement-store.ts`), tested without data.
 *
 * No source dates every event. What is known, and how well:
 *
 * - the StarLight pass of a month runs from its first to its last day (the
 *   patch notes say so when they list it: "from 12/01 to 12/31");
 * - the Collector draw of a month: the day the skin module gives it, else
 *   only the month (the wiki's monthly list); no end date;
 * - draws and collaborations: the release day of their skins in the skin
 *   module, one event per series and day; no end date;
 * - events the official patch notes list with their dates, start and end,
 *   when they list any.
 *
 * Nothing else is guessed: an unknown end stays unknown.
 */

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
  /** As in the game: "StarLight", "Collector", a series, an event of the notes. */
  name: string;
  /** YYYY-MM-DD, or YYYY-MM when only the month is known. */
  start: string;
  /** YYYY-MM-DD; null when no source gives it. */
  end: string | null;
  skins: EventSkinRef[];
  image: string | null;
  /** Patch notes that date it, for an event they list. */
  patch: string | null;
}

/** A calendar skin, as the events calendar holds it (`EventSkin`). */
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
  /** Skins of draws, collaborations and other limited events. */
  event: MonthSkin[];
}

export interface PatchEventInput {
  name: string;
  start: string;
  end: string;
  patch: string;
}

/** An event that started this many days ago is still news; older, it is not posted. */
export const EVENT_GRACE_DAYS = 2;
/** At most this many posts in one detection, and this many events in one post. */
export const MAX_EVENT_POSTS = 3;
export const MAX_EVENTS_PER_POST = 6;
/** Skins named under one event. */
export const MAX_EVENT_SKINS = 6;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Series that are a shop category, not an event: a rarity ("Elite",
 * "Special 10th"), a pass or season reward, a tournament or community skin.
 * Their skins have no fixed price in the module either, which files them
 * with the draws (`obtainMode`), but no event starts with them.
 */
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

/** The day an event's post belongs to: its start, the first of the month when only the month is known. */
export const startDay = (e: Pick<GameEvent, "start">) => (e.start.length === 7 ? `${e.start}-01` : e.start);

/** Every event the data dates, by start. */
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
    // A series without a name, or dated to the month only, says nothing of an event's day.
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

  // An event of the notes that is a draw of the module (same day, its name
  // within the notes' one: "Soul Vessels" in "Soul Vessels Draw") is one
  // event: the notes' name and end, the module's skins.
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
 * Whether an event is news on `today`: it started today or in the last
 * `EVENT_GRACE_DAYS` days (a month-only start counts from the 1st, its
 * earliest possible day), and has not ended. An event that starts later is
 * posted on its day; one that started earlier never is, so a deployment
 * never posts the month's past events.
 */
export function isFresh(e: Pick<GameEvent, "start" | "end">, today: string): boolean {
  const day = startDay(e);
  return day <= today && day >= shift(today, -EVENT_GRACE_DAYS) && (!e.end || e.end >= today);
}

/** Short stable hash of a text, for keys that must stay under 120 characters. */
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
 * One candidate per start day among the fresh events, newest day first:
 * the events starting the same day make one post. The key names the day
 * and the events in it. The store leaves out the events already announced
 * (`announcedEventIds`) before calling this: an event is posted once, on
 * whichever of its grace days the detection runs, and one the data adds
 * later that day makes a post of its own.
 *
 * The payload keeps `month` and `url`: a bot that only knows the monthly
 * calendar post still shows "Events: December 2026" and its link.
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

/** Ids of the events in stored `events` payloads (the monthly posts of before carry none). */
export function announcedEventIds(payloads: readonly unknown[]): Set<string> {
  const ids = new Set<string>();
  for (const p of payloads) {
    const events = (p as { events?: unknown } | null)?.events;
    if (!Array.isArray(events)) continue;
    for (const e of events) if (typeof (e as { id?: unknown })?.id === "string") ids.add((e as { id: string }).id);
  }
  return ids;
}
