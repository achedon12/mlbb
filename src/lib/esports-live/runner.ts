import heroes from "@/data/game/heroes.json";
import * as liquipedia from "../../../scripts/liquipedia.mjs";
import { log, logError } from "@/lib/log";
import { tournaments, type Tournament } from "@/lib/esports";
import { botConfig } from "@/lib/bot/config";
import { liveEnabled } from "./switch";
import { backoff, isRunning, mergeLive, nextReadIn, planAnnouncements } from "./plan";
import { readTournament, sourceAtOf, type LiquipediaClient } from "./refresh";
import { acquire, liveRowsFromDb, loadState, recordLive, release, saveRead, saveSchedule } from "./store";

/**
 * Ticks every five minutes; only running tournaments are read. Off with `ESPORTS_LIVE=off`. Never throws: pages
 * keep the last good read.
 */

const TICK_MS = 5 * 60_000;
const FIRST_TICK_MS = 60_000;

let running = false;

async function tournamentTick(base: Tournament, merged: Tournament, now: Date): Promise<void> {
  if (!(await acquire(base.slug, now))) return;
  try {
    const state = await loadState(base.slug);
    let shown = merged;
    if (!state.nextFetchAt || state.nextFetchAt <= now) {
      try {
        const read = await readTournament(liquipedia as unknown as LiquipediaClient, base, state.cache, heroes as { slug: string; name: string }[], now);
        const sourceAt = sourceAtOf(read.tournament);
        shown = mergeLive([base], [{ slug: base.slug, tournament: read.tournament, sourceAt }])[0];
        const next = new Date(now.getTime() + nextReadIn(shown, now));
        await saveRead(base.slug, { tournament: read.tournament, sourceAt, cache: read.cache }, new Date(), next);
        await log("info", "esports live: read", { slug: base.slug, changed: read.changed, requests: read.requests, next: next.toISOString() });
      } catch (error) {
        const failures = state.failures + 1;
        const next = new Date(now.getTime() + backoff(failures));
        await saveSchedule(base.slug, { failures, nextFetchAt: next });
        await logError("esports live: read failed", error, { slug: base.slug, failures, next: next.toISOString() });
      }
    }

    const config = botConfig();
    if (!config) return;
    const plan = planAnnouncements(shown, state.announced, now);
    const changed = JSON.stringify(plan.announced) !== JSON.stringify(state.announced);
    if (!plan.candidates.length && !changed) return;
    const created = await recordLive(base.slug, plan.candidates, plan.announced);
    // The champion, as the six-hourly chores would find it, but as soon as it is known.
    const { recordAnnouncements } = await import("@/lib/bot/announcement-store");
    const champion = shown.champion ? await recordAnnouncements(now, mergeLive(tournaments, [{ slug: shown.slug, tournament: shown, sourceAt: new Date() }])) : 0;
    if (created + champion > 0) {
      await log("info", "esports live: new posts", { slug: base.slug, created: created + champion });
      const { flushAnnouncements } = await import("@/lib/bot/client");
      await flushAnnouncements(config).catch(() => undefined);
    }
  } finally {
    await release(base.slug).catch(() => undefined);
  }
}

/** One Liquipedia request at a time. */
export async function tick(now = new Date()): Promise<void> {
  if (running || !liveEnabled()) return;
  running = true;
  try {
    const merged = mergeLive(tournaments, await liveRowsFromDb());
    for (const [i, t] of merged.entries()) {
      if (!isRunning(t, now)) continue;
      await tournamentTick(tournaments[i], t, now).catch((error) => logError("esports live: round failed", error, { slug: t.slug }));
    }
  } catch (error) {
    await logError("esports live: round failed", error);
  } finally {
    running = false;
  }
}

export function startEsportsLive(): void {
  if (!liveEnabled()) return;
  setTimeout(() => void tick(), FIRST_TICK_MS).unref();
  setInterval(() => void tick(), TICK_MS).unref();
}
