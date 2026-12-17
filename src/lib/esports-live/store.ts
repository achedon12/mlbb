import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { Tournament } from "@/lib/esports";
import type { Announced, LiveCandidate, LiveRow } from "./plan";
import type { LiveCache } from "./refresh";

/**
 * The live esports rows (`EsportsLive`), one per running tournament. Both
 * site slots run during a deployment: a short lease on the row makes only
 * one of them read Liquipedia and announce.
 */

/** A read that hangs (Liquipedia's own back-off waits minutes) keeps its lease this long at most. */
export const LEASE_MS = 15 * 60_000;

export async function liveRowsFromDb(): Promise<LiveRow[]> {
  const rows = await db().esportsLive.findMany({ select: { slug: true, tournament: true, sourceAt: true } });
  return rows.map((r) => ({ slug: r.slug, tournament: (r.tournament ?? null) as unknown as Tournament | null, sourceAt: r.sourceAt }));
}

/** Takes the row for this process, creating it the first time; false when the other slot holds it. */
export async function acquire(slug: string, now: Date): Promise<boolean> {
  await db().esportsLive.createMany({ data: [{ slug }], skipDuplicates: true });
  const { count } = await db().esportsLive.updateMany({
    where: { slug, OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] },
    data: { leaseUntil: new Date(now.getTime() + LEASE_MS) },
  });
  return count === 1;
}

export async function release(slug: string): Promise<void> {
  await db().esportsLive.update({ where: { slug }, data: { leaseUntil: null } });
}

export interface LiveState {
  cache: LiveCache;
  announced: Announced;
  nextFetchAt: Date | null;
  failures: number;
}

export async function loadState(slug: string): Promise<LiveState> {
  const row = await db().esportsLive.findUniqueOrThrow({
    where: { slug },
    select: { cache: true, announced: true, nextFetchAt: true, failures: true },
  });
  return {
    cache: (row.cache ?? {}) as LiveCache,
    announced: (row.announced ?? {}) as Announced,
    nextFetchAt: row.nextFetchAt,
    failures: row.failures,
  };
}

export async function saveRead(
  slug: string,
  read: { tournament: Tournament; sourceAt: Date | null; cache: LiveCache },
  now: Date,
  nextFetchAt: Date,
): Promise<void> {
  await db().esportsLive.update({
    where: { slug },
    data: {
      tournament: read.tournament as unknown as Prisma.InputJsonValue,
      sourceAt: read.sourceAt,
      cache: read.cache as unknown as Prisma.InputJsonValue,
      fetchedAt: now,
      failures: 0,
      nextFetchAt,
    },
  });
}

export async function saveSchedule(slug: string, data: { failures?: number; nextFetchAt: Date }): Promise<void> {
  await db().esportsLive.update({ where: { slug }, data });
}

/**
 * Records the posts a read brings, and what is now known to be announced, in
 * one transaction: a crash between the two never posts twice nor forgets.
 * The (type, key) pair is unique, a second insert of the same post is
 * skipped. Returns how many posts were created.
 */
export async function recordLive(slug: string, candidates: LiveCandidate[], announced: Announced): Promise<number> {
  const [created] = await db().$transaction([
    db().announcement.createMany({
      data: candidates.map((c) => ({ type: c.type, key: c.key, payload: c.payload as unknown as Prisma.InputJsonValue })),
      skipDuplicates: true,
    }),
    db().esportsLive.update({ where: { slug }, data: { announced: announced as unknown as Prisma.InputJsonValue } }),
  ]);
  return created.count;
}
