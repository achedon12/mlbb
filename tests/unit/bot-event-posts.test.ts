import { describe, expect, it } from "vitest";
import {
  announcedEventIds,
  eventCandidates,
  gameEvents,
  isFresh,
  MAX_EVENT_POSTS,
  MAX_EVENT_SKINS,
  type GameEvent,
  type MonthInput,
  type MonthSkin,
} from "@/lib/bot/event-posts";
import { detect, plan } from "@/lib/bot/announcements";
import { announcementSources } from "@/lib/bot/announcement-store";

const skin = (o: Partial<MonthSkin>): MonthSkin => ({ hero: "miya", name: "Skin", series: null, release: null, image: null, ...o });
const heroName = (slug: string) => slug[0].toUpperCase() + slug.slice(1);

const months: MonthInput[] = [
  {
    month: "2026-12",
    starlight: [skin({ hero: "suyou", name: "Frostblade Duelist", series: "StarLight", release: "2026-12", image: "/visuels/suyou.webp" })],
    collector: [skin({ hero: "bruno", name: "The Purifier", series: "Collector", release: "2026-12" })],
    event: [
      skin({ hero: "obsidia", name: "Imperatrix Arashi", series: "The Aspirants", release: "2026-12-17", image: "/visuels/obsidia.webp" }),
      skin({ hero: "selena", name: "Silverbolt Raiko", series: "The Aspirants", release: "2026-12-17" }),
      skin({ hero: "zilong", name: "Ascendant of Flame", series: null, release: "2026-12-17" }),
      skin({ hero: "chang-e", name: "Golden Osmanthus", series: "Elite", release: "2026-12-17" }),
      skin({ hero: "nana", name: "Stardust Dreamer", series: "Epic 10th", release: "2026-12-17" }),
      skin({ hero: "layla", name: "Month only", series: "Zodiac", release: "2026-12" }),
    ],
  },
  { month: "2026-11", starlight: [], collector: [skin({ hero: "sun", name: "Celestial Rebel", release: "2026-11-07" })], event: [] },
];

const patchEvents = [
  { name: "Tidal Treasure Hunt", start: "2026-12-16", end: "2027-01-20", patch: "2.2.40" },
  { name: "The Aspirants Draw", start: "2026-12-17", end: "2026-12-31", patch: "2.2.40" },
  { name: "Old one", start: "2026-12-02", end: "2026-12-12", patch: "2.2.38" },
];

const all = () => gameEvents({ months, patchEvents, heroName });
const byId = (id: string) => all().find((e) => e.id === id)!;

describe("in-game events from the data", () => {
  it("dates the StarLight pass to its whole month", () => {
    expect(byId("starlight:2026-12")).toMatchObject({ start: "2026-12-01", end: "2026-12-31", image: "/visuels/suyou.webp" });
    expect(byId("starlight:2026-12").skins).toEqual([{ hero: "suyou", heroName: "Suyou", name: "Frostblade Duelist" }]);
  });

  it("dates a Collector draw to its day when the skin module gives one, else to its month, without an end", () => {
    expect(byId("collector:2026-11")).toMatchObject({ start: "2026-11-07", end: null });
    expect(byId("collector:2026-12")).toMatchObject({ start: "2026-12", end: null });
  });

  it("makes one draw per series and day, merged with the patch notes' event of that day", () => {
    const draw = byId("draw:the-aspirants:2026-12-17");
    expect(draw).toMatchObject({ kind: "draw", name: "The Aspirants Draw", end: "2026-12-31", patch: "2.2.40", image: "/visuels/obsidia.webp" });
    expect(draw.skins.map((s) => s.name)).toEqual(["Imperatrix Arashi", "Silverbolt Raiko"]);
    // Without a series or a day, nothing dates an event; a shop category is none.
    const named = new Set(all().flatMap((e) => e.skins.map((s) => s.name)));
    for (const name of ["Ascendant of Flame", "Month only", "Golden Osmanthus", "Stardust Dreamer"]) expect(named.has(name)).toBe(false);
    expect(byId("patch:tidal-treasure-hunt:2026-12-16")).toMatchObject({ kind: "event", end: "2027-01-20", skins: [] });
  });

  it("is news from its start day for two more days, never before nor once over", () => {
    const e = { start: "2026-12-17", end: "2026-12-31" };
    expect(isFresh(e, "2026-12-16")).toBe(false);
    expect(isFresh(e, "2026-12-17")).toBe(true);
    expect(isFresh(e, "2026-12-19")).toBe(true);
    expect(isFresh(e, "2026-12-20")).toBe(false);
    expect(isFresh({ start: "2026-12", end: null }, "2026-12-02")).toBe(true);
    expect(isFresh({ start: "2026-12", end: null }, "2026-12-17")).toBe(false);
    expect(isFresh({ start: "2026-12-17", end: "2026-12-17" }, "2026-12-18")).toBe(false);
  });
});

describe("event posts", () => {
  const pages = new Set(["2026-12", "2026-11"]);

  it("posts nothing of the month's past events on a deployment day", () => {
    // December 17: the StarLight and the Collector of the 1st, the event of the 2nd are past.
    const posts = eventCandidates(all(), "2026-12-17", pages);
    const ids = posts.flatMap((p) => (p.payload.events as GameEvent[]).map((e) => e.id));
    expect(ids).toEqual(["draw:the-aspirants:2026-12-17", "patch:tidal-treasure-hunt:2026-12-16"]);
  });

  it("groups the events of a day into one post, newest day first", () => {
    const posts = eventCandidates(all(), "2026-12-01", pages);
    expect(posts).toHaveLength(1);
    expect(posts[0].key).toMatch(/^2026-12-01:[a-z0-9]+$/);
    expect(posts[0].payload).toMatchObject({ month: "2026-12", day: "2026-12-01", url: "/events/2026-12", image: "/visuels/suyou.webp" });
    expect((posts[0].payload.events as GameEvent[]).map((e) => e.id)).toEqual(["starlight:2026-12", "collector:2026-12"]);
    const two = eventCandidates(all(), "2026-12-17", pages);
    expect(two.map((p) => p.payload.day)).toEqual(["2026-12-17", "2026-12-16"]);
  });

  it("caps the posts and the skins of one detection", () => {
    const many: GameEvent[] = Array.from({ length: 3 }, (_, i) => ({
      id: `patch:e${i}`, kind: "event", name: `E${i}`, start: `2026-12-1${5 + i}`, end: null, image: null, patch: "1",
      skins: Array.from({ length: 9 }, (_, j) => ({ hero: "miya", heroName: "Miya", name: `S${j}` })),
    }));
    many.push({ ...many[0], id: "patch:e9", start: "2026-12-14" });
    const posts = eventCandidates(many, "2026-12-17", pages);
    expect(posts).toHaveLength(MAX_EVENT_POSTS);
    const first = (posts[0].payload.events as { skins: unknown[]; more: number }[])[0];
    expect(first.skins).toHaveLength(MAX_EVENT_SKINS);
    expect(first.more).toBe(9 - MAX_EVENT_SKINS);
  });

  it("links to the calendar when the month has no page", () => {
    expect(eventCandidates(all(), "2026-12-17", new Set()).every((p) => p.payload.url === "/events")).toBe(true);
  });

  it("knows the events already posted, a post of the old monthly kind holding none", () => {
    const [post] = eventCandidates(all(), "2026-12-17", pages);
    const ids = announcedEventIds([post.payload, { month: "2026-11", url: "/events/2026-11" }, null]);
    expect([...ids]).toEqual(["draw:the-aspirants:2026-12-17"]);
    // The next detection, without them: the event of the day before only.
    const left = all().filter((e) => !ids.has(e.id));
    expect(eventCandidates(left, "2026-12-18", pages).map((p) => p.payload.day)).toEqual(["2026-12-16"]);
  });

  it("is news, not a baseline, once the type is known", () => {
    const sources = { ...announcementSources(), events: all(), eventMonths: [...pages] };
    const rows = plan(detect(sources, "2026-12-17"), new Set(["events"])).filter((r) => r.type === "events");
    expect(rows.length).toBe(2);
    expect(rows.every((r) => !r.silent)).toBe(true);
  });

  it("reads the site's real events without throwing", () => {
    const { events } = announcementSources();
    expect(events.some((e) => e.kind === "starlight")).toBe(true);
    for (const e of events) {
      expect(e.start).toMatch(/^\d{4}-\d{2}(-\d{2})?$/);
      expect(e.id.length).toBeLessThanOrEqual(120);
    }
  });
});
