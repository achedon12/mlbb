import { databaseConfigured } from "@/lib/db";
import { log } from "@/lib/log";
import type { TierResults } from "./tier-vote";

/**
 * The latest community tier list, as the page shows it. Kept a few minutes
 * in the process; a database that does not answer within two seconds, or
 * at all, shows the page without results: it never fails nor waits for this.
 */

const KEEP_MS = 5 * 60_000;
const TIMEOUT_MS = 2_000;

let kept: { at: number; results: TierResults | null } | null = null;

export async function communityTierList(): Promise<TierResults | null> {
  if (!databaseConfigured()) return null;
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.results;
  try {
    const { latestResults } = await import("./store");
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS).unref());
    const results = await Promise.race([latestResults(), timeout]);
    kept = { at: Date.now(), results };
    return results;
  } catch (error) {
    await log("warning", "community tier list not read", { error: error instanceof Error ? error.message : String(error) });
    kept = { at: Date.now(), results: kept?.results ?? null };
    return kept.results;
  }
}
