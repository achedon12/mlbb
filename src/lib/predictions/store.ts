import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { guildOrOfficial } from "@/lib/bot/official";
import type { Tournament } from "@/lib/esports";
import { isRunning, liveMatches } from "@/lib/esports-live/plan";
import {
  candidates,
  dueDays,
  isLocked,
  oracles,
  rankPredictors,
  rerank,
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
 * `Prediction`, one `PredictionPost` per server) and the bot's one-off
 * records (`CommunityRecord`). The bot drives: every minute it asks what to
 * do in each server with a predictions channel (`syncPredictions`), does it
 * in Discord, and reports back.
 */

/** A record left `pending` this long (the bot stopped mid-way) may be taken again. */
export const RECORD_LEASE_MS = 30 * 60_000;
/** A post claimed and not reported this long ago may be claimed again. */
export const POST_LEASE_MS = 10 * 60_000;
/** Leaderboards show this many predictors. */
export const BOARD_SIZE = 10;
/** Tournaments whose predictions are still followed after their end (the Oracle). */
const FOLLOW_DAYS = 30;
/** A cap, not a page: more servers than the bot will have with predictions on. */
const MAX_GUILDS = 5_000;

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

/** What the bot does in one server: `channelId` is where new posts go (null: none, only edits). */
export interface GuildWork {
  guildId: string;
  channelId: string | null;
  post: MatchView[];
  lock: MatchView[];
  resolve: ResolveTask[];
  days: BoardTask[];
  oracle: BoardTask[];
}

/** The top-level lists are for a bot from before the posts were per server: always empty now. */
export interface SyncAnswer {
  post: MatchView[];
  lock: MatchView[];
  resolve: ResolveTask[];
  days: BoardTask[];
  oracle: BoardTask[];
  guilds?: GuildWork[];
}

type MatchRow = Awaited<ReturnType<ReturnType<typeof db>["predictionMatch"]["findMany"]>>[number];

const view = (m: MatchRow, t: Pick<Tournament, "name"> | undefined, post: { channelId: string | null; messageId: string | null } | null): MatchView => ({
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
  channelId: post?.channelId ?? null,
  messageId: post?.messageId ?? null,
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

/** Who predicted at least one of the tournament's matches from this server. */
export async function participants(slug: string, guildId: string): Promise<Set<string>> {
  const rows = await db().prediction.findMany({ where: { guildId, match: { slug } }, distinct: ["discordUserId"], select: { discordUserId: true } });
  return new Set(rows.map((r) => r.discordUserId));
}

/** A tournament's leaderboard among one server's predictors (the points stay global). */
export async function guildStandings(slug: string, guildId: string, board?: Standing[]): Promise<Standing[]> {
  return rerank(board ?? (await standings(slug)), await participants(slug, guildId));
}

async function doneKeys(prefix: string): Promise<Set<string>> {
  const rows = await db().communityRecord.findMany({ where: { key: { startsWith: prefix }, status: "done" }, select: { key: true } });
  return new Set(rows.map((r) => r.key));
}

/** Servers with a predictions channel, the bot still in them. */
async function predictionTargets(): Promise<Map<string, string>> {
  const rows = await db().guildSettings.findMany({
    where: { predictionsChannelId: { not: null }, guild: { leftAt: null } },
    select: { guildId: true, predictionsChannelId: true },
    orderBy: { guildId: "asc" },
    take: MAX_GUILDS,
  });
  return new Map(rows.map((r) => [r.guildId, r.predictionsChannelId!]));
}

/**
 * One round: the matches the tracker brings are opened, results copied,
 * and the bot is told, per server, what to post, close, settle, and which
 * leaderboards are due (ranked among that server's predictors). `shown`:
 * every tournament as the pages show them (live reads included).
 * `perGuild` false: a bot from before, which gets nothing to do.
 */
export async function syncPredictions(shown: Tournament[], now: Date, perGuild = true): Promise<SyncAnswer> {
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
    // A schedule moved before any post: the posts show the new time.
    for (const c of open) {
      await db().predictionMatch.updateMany({
        where: { slug: t.slug, key: c.key, messageId: null, posts: { none: { messageId: { not: null } } }, startsAt: { not: c.startsAt } },
        data: { startsAt: c.startsAt, bestOf: c.bestOf },
      });
    }
    followed.add(t.slug);
  }

  const answer: SyncAnswer = { post: [], lock: [], resolve: [], days: [], oracle: [] };
  const targets = perGuild ? await predictionTargets() : new Map<string, string>();
  const doneDays = await doneKeys("predictions:day:");
  const doneOracles = await doneKeys("predictions:oracle:");
  const work = new Map<string, GuildWork>();
  const workOf = (guildId: string): GuildWork => {
    let w = work.get(guildId);
    if (!w) {
      w = { guildId, channelId: targets.get(guildId) ?? null, post: [], lock: [], resolve: [], days: [], oracle: [] };
      work.set(guildId, w);
    }
    return w;
  };

  for (const slug of followed) {
    const t = bySlug.get(slug);
    const tracker = t ? liveMatches(t) : [];
    const rows = await db().predictionMatch.findMany({ where: { slug }, orderBy: [{ startsAt: "asc" }, { id: "asc" }], include: { posts: true } });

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
      if (!perGuild) continue;
      const posted = new Map(m.posts.filter((p) => p.messageId).map((p) => [p.guildId, p]));
      if (!m.winner && !m.void && !isLocked({ ...m, lockedAt: null }, now)) {
        for (const guildId of targets.keys()) if (!posted.has(guildId)) workOf(guildId).post.push(view(m, t, null));
      }
      let settled: Omit<ResolveTask, keyof MatchView> | null = null;
      for (const p of posted.values()) {
        if (p.resolvedAt) continue;
        if (m.winner || m.void) {
          if (!settled) {
            const picks = await db().prediction.findMany({ where: { matchId: m.id }, select: { pick: true, scoreA: true, scoreB: true } });
            const result = resultOfRow(m);
            const right = result ? picks.filter((x) => x.pick === result.winner) : [];
            settled = {
              result,
              void: m.void,
              shares: shares(picks.map((x) => x.pick as Side)),
              correct: right.length,
              exact: right.filter((x) => x.scoreA !== null && x.scoreA === result?.scoreA && x.scoreB === result?.scoreB).length,
            };
          }
          workOf(p.guildId).resolve.push({ ...view(m, t, p), ...settled });
        } else if (!p.lockedAt && isLocked({ ...m, lockedAt: null }, now)) workOf(p.guildId).lock.push(view(m, t, p));
      }
    }
    if (!perGuild) continue;

    // Leaderboards, in the servers that posted this tournament's matches and still have a channel.
    const name = t?.name ?? slug;
    const url = `/esports/${slug}`;
    const guilds = new Set(rows.flatMap((m) => m.posts.filter((p) => p.messageId && targets.has(p.guildId)).map((p) => p.guildId)));
    let board: Standing[] | null = null;
    for (const guildId of guilds) {
      const postOf = (m: (typeof rows)[number]) => m.posts.find((p) => p.guildId === guildId && p.messageId);
      const stored = rows.map((m) => ({ startsAt: m.startsAt, posted: Boolean(postOf(m)), resolved: Boolean(postOf(m)?.resolvedAt) }));
      const prefix = `predictions:day:${guildId}:${slug}:`;
      const done = new Set([...doneDays].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)));
      const days = dueDays(stored, tracker, Boolean(t?.champion), done, now);
      const mine = stored.filter((m) => m.posted);
      const oracleKey = `predictions:oracle:${guildId}:${slug}`;
      const oracleDue = Boolean(t?.champion) && mine.length > 0 && mine.every((m) => m.resolved) && !doneOracles.has(oracleKey);
      if (!days.length && !oracleDue) continue;
      board ??= await standings(slug);
      const local = await guildStandings(slug, guildId, board);
      for (const day of days) workOf(guildId).days.push({ key: `${prefix}${day}`, slug, tournament: name, url, day, entries: local.slice(0, BOARD_SIZE) });
      if (oracleDue) {
        workOf(guildId).oracle.push({ key: oracleKey, slug, tournament: t?.shortName || name, url, day: null, entries: local.slice(0, BOARD_SIZE), winners: oracles(local) });
      }
    }
  }
  if (perGuild) answer.guilds = [...work.values()];
  return answer;
}

/**
 * Claims a match's post in a server before the bot sends it: false when it
 * is posted there, or another attempt holds it (a lease that runs out).
 */
export async function claimPost(id: number, guildId: string, now: Date): Promise<boolean> {
  if (!(await db().predictionMatch.findUnique({ where: { id }, select: { id: true } }))) return false;
  await db().predictionPost.createMany({ data: [{ matchId: id, guildId }], skipDuplicates: true });
  const { count } = await db().predictionPost.updateMany({
    where: { matchId: id, guildId, messageId: null, OR: [{ claimUntil: null }, { claimUntil: { lt: now } }] },
    data: { claimUntil: new Date(now.getTime() + POST_LEASE_MS) },
  });
  return count === 1;
}

/** A claimed post that failed: free to try again at once. */
export async function releasePost(id: number, guildId: string): Promise<void> {
  await db().predictionPost.updateMany({ where: { matchId: id, guildId, messageId: null }, data: { claimUntil: null } });
}

/** The bot posted, closed or settled a match's message in a server (none given: the official one). */
export async function markMatch(
  id: number,
  change: { posted?: { channelId: string; messageId: string }; locked?: boolean; resolved?: boolean },
  now: Date,
  guildId?: string,
): Promise<boolean> {
  const guild = guildOrOfficial(guildId);
  if (!(await db().predictionMatch.findUnique({ where: { id }, select: { id: true } }))) return false;
  const data: { channelId?: string; messageId?: string; postedAt?: Date; claimUntil?: null; lockedAt?: Date; resolvedAt?: Date } = {};
  if (change.posted) Object.assign(data, { channelId: change.posted.channelId, messageId: change.posted.messageId, postedAt: now, claimUntil: null });
  if (change.locked) data.lockedAt = now;
  if (change.resolved) data.resolvedAt = now;
  if (change.posted) {
    await db().predictionPost.upsert({ where: { matchId_guildId: { matchId: id, guildId: guild } }, create: { matchId: id, guildId: guild, ...data }, update: data });
    return true;
  }
  const { count } = await db().predictionPost.updateMany({ where: { matchId: id, guildId: guild }, data });
  return count === 1;
}

export type VoteAnswer =
  | { status: "ok"; choice: Choice; teamA: string; teamB: string; startsAt: string }
  | { status: "locked" | "unknown" | "invalid" };

/** A member's prediction, kept or changed while the match has not started. */
export async function vote(
  id: number,
  member: { discordUserId: string; discordUserName: string; guildId?: string },
  choice: Choice,
  now: Date,
): Promise<VoteAnswer> {
  const match = await db().predictionMatch.findUnique({ where: { id }, include: { posts: { where: { messageId: { not: null } }, take: 1, select: { guildId: true } } } });
  if (!match || (!match.messageId && !match.posts.length)) return { status: "unknown" };
  if (isLocked(match, now)) return { status: "locked" };
  if (!validChoice(choice, match.bestOf)) return { status: "invalid" };
  // A team chosen again keeps the exact score already given for it.
  const previous = await db().prediction.findUnique({ where: { matchId_discordUserId: { matchId: id, discordUserId: member.discordUserId } } });
  const kept =
    choice.scoreA === null && previous && previous.pick === choice.pick ? { scoreA: previous.scoreA, scoreB: previous.scoreB } : { scoreA: choice.scoreA, scoreB: choice.scoreB };
  const data = { discordUserName: member.discordUserName, pick: choice.pick, ...kept, updatedAt: now, guildId: guildOrOfficial(member.guildId) };
  await db().prediction.upsert({
    where: { matchId_discordUserId: { matchId: id, discordUserId: member.discordUserId } },
    create: { matchId: id, discordUserId: member.discordUserId, ...data },
    update: data,
  });
  return { status: "ok", choice: { pick: choice.pick, ...kept }, teamA: match.teamA, teamB: match.teamB, startsAt: match.startsAt.toISOString() };
}

/** The tournament whose leaderboard `/predictions` shows by default: the latest one posted (in that server, when given). */
export async function latestSlug(guildId?: string): Promise<string | null> {
  const row = await db().predictionMatch.findFirst({
    where: { posts: { some: { messageId: { not: null }, ...(guildId ? { guildId } : {}) } } },
    orderBy: { startsAt: "desc" },
    select: { slug: true },
  });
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
