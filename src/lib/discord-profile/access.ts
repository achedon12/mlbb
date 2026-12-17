import { createHash } from "node:crypto";
import { SNAPSHOT_MAX_MS } from "./snapshot";

/**
 * Someone else's card shows only when they made it public; figures older than 30 days never show. For someone
 * else's card "not linked", "private" and "too old" answer alike: the bot must not reveal who linked an account.
 */

/** In its own namespace: the id itself is never stored. */
export const profileDiscordKey = (discordId: string) =>
  createHash("sha256").update(`mlbbdex-profile-card:${discordId}`).digest("hex").slice(0, 24);

export const isDiscordId = (v: string | null | undefined): v is string => typeof v === "string" && /^\d{17,20}$/.test(v);

export interface CardRow {
  public: boolean;
  snapshotAt: Date;
}

export type CardAccess =
  | { ok: true; own: boolean }
  | { ok: false; reason: "notLinked" | "stale" | "unavailable" };

export function cardAccess(o: { viewer: string; target: string; row: CardRow | null; now: number }): CardAccess {
  const own = o.viewer === o.target;
  const fresh = o.row !== null && o.now - o.row.snapshotAt.getTime() <= SNAPSHOT_MAX_MS;
  if (own) {
    if (!o.row) return { ok: false, reason: "notLinked" };
    return fresh ? { ok: true, own } : { ok: false, reason: "stale" };
  }
  return o.row?.public && fresh ? { ok: true, own } : { ok: false, reason: "unavailable" };
}

/** Older rows are deleted by the site's chores. */
export const keptSince = (now: number) => new Date(now - SNAPSHOT_MAX_MS);
