import { log } from "@/lib/log";
import { tournaments, type Tournament } from "@/lib/esports";
import { mergeLive, type LiveRow } from "./plan";
import { liveEnabled } from "./switch";

/**
 * Rows are kept a minute per process; a slow or absent database leaves the built data: a page never fails nor
 * waits for this.
 */

const KEEP_MS = 60_000;
const TIMEOUT_MS = 2_000;
const QUIET_MS = 10 * 60_000;

let kept: { at: number; rows: LiveRow[] } | null = null;
let pending: Promise<LiveRow[]> | null = null;
let lastWarning = 0;

async function rows(): Promise<LiveRow[]> {
  if (!liveEnabled()) return [];
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.rows;
  pending ??= (async () => {
    try {
      const { liveRowsFromDb } = await import("./store");
      const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS).unref());
      const found = await Promise.race([liveRowsFromDb(), timeout]);
      kept = { at: Date.now(), rows: found };
      return found;
    } catch (error) {
      if (Date.now() - lastWarning > QUIET_MS) {
        lastWarning = Date.now();
        await log("warning", "esports live: rows not read, built data shown", { error: error instanceof Error ? error.message : String(error) });
      }
      // Tried again at the next minute, not on every render.
      kept = { at: Date.now(), rows: kept?.rows ?? [] };
      return kept.rows;
    } finally {
      pending = null;
    }
  })();
  return pending;
}

export async function shownTournaments(): Promise<Tournament[]> {
  return mergeLive(tournaments, await rows());
}

export async function shownTournament(slug: string): Promise<Tournament | undefined> {
  if (!tournaments.some((t) => t.slug === slug)) return undefined;
  return (await shownTournaments()).find((t) => t.slug === slug);
}
