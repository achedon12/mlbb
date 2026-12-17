import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { Tournament } from "@/lib/esports";
import { isRunning, liveMatches } from "@/lib/esports-live/plan";
import {
  candidates,
  dueDays,
  isLocked,
  oracles,
  rankPredictors,
  resultOf,
  shares,
  validChoice,
  VOID_AFTER_MS,
  type Choice,
  type Result,
  type Side,
  type Standing,
} from "./logic";

/**
 * Esports predictions against the database (`PredictionMatch`,
 * `Prediction`) and the bot's one-off records in its main server
 * (`CommunityRecord`). The bot drives: every minute it asks what to do
 * (`syncPredictions`), does it in Discord, and reports back.
 */

/** A record left `pending` this long (the bot stopped mid-way) may be taken again. */
export const RECORD_LEASE_MS = 30 * 60_000;
/** Leaderboards show this many predictors. */
export const BOARD_SIZE = 10;
/** Tournaments whose predictions are still followed after their end (the Oracle). */
const FOLLOW_DAYS = 30;

export interface MatchView {
  id: number;
  slug: string;
  tournament: string;
  url: string;
  teamA: string;
  teamB: string;
  startsAt: string;
  bestOf: number;
  stage: string | null;
  round: string | null;
  channelId: string | null;
  messageId: string | null;
}

export interface ResolveTask extends MatchView {
  result: Result | null;
  void: boolean;
  shares: ReturnType<typeof shares>;
  correct: number;
  exact: number;
}

export interface BoardTask {
  key: string;
  slug: string;
  tournament: string;
  url: string;
  day: string | null;
  entries: Standing[];
  /** The Oracle task only: the predictors sharing the first place. */
  winners?: Standing[];
}

export interface SyncAnswer {
  post: MatchView[];
  lock: MatchView[];
  resolve: ResolveTask[];
  days: BoardTask[];
  oracle: BoardTask[];
}

type MatchRow = Awaited<ReturnType<ReturnType<typeof db>["predictionMatch"]["findMany"]>>[number];

const view = (m: MatchRow, t: Pick<Tournament, "name"> | undefined): MatchView => ({
  id: m.id,
  slug: m.slug,
  tournament: t?.name ?? m.slug,
  url: `/esports/${m.slug}`,
  teamA: m.teamA,
  teamB: m.teamB,
  startsAt: m.startsAt.toISOString(),
  bestOf: m.bestOf,
  stage: m.stage,
  round: m.round,
  channelId: m.channelId,
  messageId: m.messageId,
});

const resultOfRow = (m: { winner: number | null; scoreA: number | null; scoreB: number | null }): Result | null =>
  m.winner === 1 || m.winner === 2 ? { winner: m.winner, scoreA: m.scoreA, scoreB: m.scoreB } : null;

/** The leaderboard of a tournament, every predictor. */
export async function standings(slug: string): Promise<Standing[]> {
  const rows = await db().prediction.findMany({
    where: { match: { slug, winner: { not: null }, void: false } },
    select: {
      discordUserId: true,
      discordUserName: true,
      pick: true,
      scoreA: true,
      scoreB: true,
      updatedAt: true,
      match: { select: { winner: true, scoreA: true, scoreB: true } },
    },
  });
  return rankPredictors(
    rows.map((r) => ({
      discordUserId: r.discordUserId,
      discordUserName: r.discordUserName,
      pick: r.pick as Side,
      scoreA: r.scoreA,
      scoreB: r.scoreB,
      updatedAt: r.updatedAt,
      result: resultOfRow(r.match),
    })),
  );
}

async function doneKeys(prefix: string): Promise<Set<string>> {
  const rows = await db().communityRecord.findMany({ where: { key: { startsWith: prefix }, status: "done" }, select: { key: true } });
  return new Set(rows.map((r) => r.key));
}

/**
 * One round: the matches the tracker brings are opened, results copied,
 * and the bot is told what to post, close, settle, and which leaderboards
 * are due. `shown`: every tournament as the pages show them (live reads
 * included).
 */
export async function syncPredictions(shown: Tournament[], now: Date): Promise<SyncAnswer> {
  const followed = new Set(
    (
      await db().predictionMatch.findMany({
        where: { startsAt: { gte: new Date(now.getTime() - FOLLOW_DAYS * 86_400_000) } },
        distinct: ["slug"],
        select: { slug: true },
      })
    ).map((r) => r.slug),
  );
  const bySlug = new Map(shown.map((t) => [t.slug, t]));

  for (const t of shown) {
    if (!isRunning(t, now)) continue;
    const open = candidates(t, now);
    if (!open.length) continue;
    await db().predictionMatch.createMany({ data: open.map((c) => ({ slug: t.slug, ...c })), skipDuplicates: true });
    // A schedule moved before the post: the post shows the new time.
    for (const c of open) {
      await db().predictionMatch.updateMany({
        where: { slug: t.slug, key: c.key, messageId: null, startsAt: { not: c.startsAt } },
        data: { startsAt: c.startsAt, bestOf: c.bestOf },
      });
    }
    followed.add(t.slug);
  }

  const answer: SyncAnswer = { post: [], lock: [], resolve: [], days: [], oracle: [] };
  const doneDays = await doneKeys("predictions:day:");
  const doneOracles = await doneKeys("predictions:oracle:");

  for (const slug of followed) {
    const t = bySlug.get(slug);
    const tracker = t ? liveMatches(t) : [];
    const rows = await db().predictionMatch.findMany({ where: { slug }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] });

    for (const m of rows) {
      // Results first: a match settled before it was closed skips the close.
      if (!m.winner && !m.void) {
        const result = resultOf(m, tracker);
        if (result) {
          await db().predictionMatch.update({ where: { id: m.id }, data: { winner: result.winner, scoreA: result.scoreA, scoreB: result.scoreB } });
          Object.assign(m, { winner: result.winner, scoreA: result.scoreA, scoreB: result.scoreB });
        } else if (now.getTime() - m.startsAt.getTime() > VOID_AFTER_MS) {
          await db().predictionMatch.update({ where: { id: m.id }, data: { void: true } });
          m.void = true;
        }
      }
      if (!m.messageId) {
        if (!m.winner && !m.void && !isLocked(m, now)) answer.post.push(view(m, t));
        continue;
      }
      if (m.resolvedAt) continue;
      if (m.winner || m.void) {
        const picks = await db().prediction.findMany({ where: { matchId: m.id }, select: { pick: true, scoreA: true, scoreB: true } });
        const result = resultOfRow(m);
        const right = result ? picks.filter((p) => p.pick === result.winner) : [];
        answer.resolve.push({
          ...view(m, t),
          result,
          void: m.void,
          shares: shares(picks.map((p) => p.pick as Side)),
          correct: right.length,
          exact: right.filter((p) => p.scoreA !== null && p.scoreA === result?.scoreA && p.scoreB === result?.scoreB).length,
        });
      } else if (!m.lockedAt && isLocked(m, now)) answer.lock.push(view(m, t));
    }

    const name = t?.name ?? slug;
    const url = `/esports/${slug}`;
    const stored = rows.map((m) => ({ startsAt: m.startsAt, posted: Boolean(m.messageId), resolved: Boolean(m.resolvedAt) }));
    const prefix = `predictions:day:${slug}:`;
    const done = new Set([...doneDays].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)));
    const days = dueDays(stored, tracker, Boolean(t?.champion), done, now);
    const posted = rows.filter((m) => m.messageId);
    const oracleKey = `predictions:oracle:${slug}`;
    const oracleDue = Boolean(t?.champion) && posted.length > 0 && posted.every((m) => m.resolvedAt) && !doneOracles.has(oracleKey);
    if (!days.length && !oracleDue) continue;
    const board = await standings(slug);
    for (const day of days) answer.days.push({ key: `${prefix}${day}`, slug, tournament: name, url, day, entries: board.slice(0, BOARD_SIZE) });
    if (oracleDue) answer.oracle.push({ key: oracleKey, slug, tournament: t?.shortName || name, url, day: null, entries: board.slice(0, BOARD_SIZE), winners: oracles(board) });
  }
  return answer;
}

/** The bot posted, closed or settled a match's message. */
export async function markMatch(
  id: number,
  change: { posted?: { channelId: string; messageId: string }; locked?: boolean; resolved?: boolean },
  now: Date,
): Promise<boolean> {
  const data: Prisma.PredictionMatchUpdateInput = {};
  if (change.posted) Object.assign(data, { channelId: change.posted.channelId, messageId: change.posted.messageId, postedAt: now });
  if (change.locked) data.lockedAt = now;
  if (change.resolved) data.resolvedAt = now;
  const { count } = await db().predictionMatch.updateMany({ where: { id }, data });
  return count === 1;
}

export type VoteAnswer =
  | { status: "ok"; choice: Choice; teamA: string; teamB: string; startsAt: string }
  | { status: "locked" | "unknown" | "invalid" };

/** A member's prediction, kept or changed while the match has not started. */
export async function vote(
  id: number,
  member: { discordUserId: string; discordUserName: string },
  choice: Choice,
  now: Date,
): Promise<VoteAnswer> {
  const match = await db().predictionMatch.findUnique({ where: { id } });
  if (!match?.messageId) return { status: "unknown" };
  if (isLocked(match, now)) return { status: "locked" };
  if (!validChoice(choice, match.bestOf)) return { status: "invalid" };
  // A team chosen again keeps the exact score already given for it.
  const previous = await db().prediction.findUnique({ where: { matchId_discordUserId: { matchId: id, discordUserId: member.discordUserId } } });
  const kept =
    choice.scoreA === null && previous && previous.pick === choice.pick ? { scoreA: previous.scoreA, scoreB: previous.scoreB } : { scoreA: choice.scoreA, scoreB: choice.scoreB };
  const data = { discordUserName: member.discordUserName, pick: choice.pick, ...kept, updatedAt: now };
  await db().prediction.upsert({
    where: { matchId_discordUserId: { matchId: id, discordUserId: member.discordUserId } },
    create: { matchId: id, discordUserId: member.discordUserId, ...data },
    update: data,
  });
  return { status: "ok", choice: { pick: choice.pick, ...kept }, teamA: match.teamA, teamB: match.teamB, startsAt: match.startsAt.toISOString() };
}

/** The tournament whose leaderboard `/predictions` shows by default: the latest one predicted. */
export async function latestSlug(): Promise<string | null> {
  const row = await db().predictionMatch.findFirst({ where: { messageId: { not: null } }, orderBy: { startsAt: "desc" }, select: { slug: true } });
  return row?.slug ?? null;
}

// ─────────────────────────────────────────────────────────────
// One-off records
// ─────────────────────────────────────────────────────────────

export interface CommunityRecordView {
  key: string;
  status: string;
  data: Record<string, unknown>;
}

const asView = (r: { key: string; status: string; data: unknown }): CommunityRecordView => ({
  key: r.key,
  status: r.status,
  data: r.data && typeof r.data === "object" && !Array.isArray(r.data) ? (r.data as Record<string, unknown>) : {},
});

export async function readRecord(key: string): Promise<CommunityRecordView | null> {
  const row = await db().communityRecord.findUnique({ where: { key } });
  return row ? asView(row) : null;
}

/**
 * Takes a record for the bot: created `pending`, or taken again when a
 * pending one is older than the lease (the bot stopped mid-way). False when
 * it is done, or another attempt holds it.
 */
export async function claimRecord(key: string, now: Date): Promise<boolean> {
  const { count } = await db().communityRecord.createMany({ data: [{ key, status: "pending", updatedAt: now }], skipDuplicates: true });
  if (count === 1) return true;
  const taken = await db().communityRecord.updateMany({
    where: { key, status: "pending", updatedAt: { lt: new Date(now.getTime() - RECORD_LEASE_MS) } },
    data: { updatedAt: now },
  });
  return taken.count === 1;
}

/** Done, with what to remember; also how a role's id and holders are kept. */
export async function completeRecord(key: string, data: Record<string, unknown>, now: Date): Promise<void> {
  const json = data as Prisma.InputJsonValue;
  await db().communityRecord.upsert({ where: { key }, create: { key, status: "done", data: json, updatedAt: now }, update: { status: "done", data: json, updatedAt: now } });
}

/** A pending record given up (the post failed): it may be tried again at once. */
export async function releaseRecord(key: string): Promise<void> {
  await db().communityRecord.deleteMany({ where: { key, status: "pending" } });
}
