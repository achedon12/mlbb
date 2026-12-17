import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { score, type Side } from "@/lib/predictions/logic";
import { shiftDay } from "@/lib/quiz";
import { currentStreak, levelOf, MILESTONES, needsReminder, NO_ACTIVITY, XP, xpOf, type Activity, type LevelView } from "./logic";

/**
 * Activity levels and streak reminders against the database, for the
 * bot's routes (`/api/bot/levels`, `/api/bot/streaks`). XP is read from
 * the activity tables themselves (nothing is counted twice, nothing drifts);
 * only what the bot did is stored: each server's milestone per member
 * (`CommunityLevel`, claimed before the role and the post) and the
 * reminders (`StreakReminder`, claimed before the DM).
 */

const LEASE_MS = 10 * 60_000;
/** Level-ups handed to the bot per round. */
export const SYNC_MAX = 50;
/** Members whose activity is read per round, at most. */
const RECENT_MAX = 5000;
/** Streaks are counted back this far at most. */
const STREAK_DAYS = 366;
/** A member reminded through a server played there within this many days. */
const REMINDER_GUILD_DAYS = 60;
const REMINDERS_MAX = 200;
export const BOARD_SIZE = 10;
/** Members ranked in a server's leaderboard, at most. */
const BOARD_POOL = 5000;

const today = (now: Date) => now.toISOString().slice(0, 10);
const unique = (ids: Iterable<string>) => [...new Set(ids)];

// ─────────────────────────────────────────────────────────────
// XP
// ─────────────────────────────────────────────────────────────

/** Every member's activity, all servers together (a daily game counts once per day, wherever played). */
export async function activities(ids: string[]): Promise<Map<string, Activity>> {
  const out = new Map<string, Activity>(ids.map((id) => [id, { ...NO_ACTIVITY }]));
  if (!ids.length) return out;
  const get = (id: string) => out.get(id) ?? out.set(id, { ...NO_ACTIVITY }).get(id)!;

  const daily = await db().$queryRaw<{ id: string; plays: number; quick: number; quiz: number }[]>`
    SELECT "discordUserId" AS id,
      count(*)::int AS plays,
      (count(*) FILTER (WHERE game <> 'quiz' AND score <= ${XP.quickSolveGuesses}))::int AS quick,
      (COALESCE(sum(score) FILTER (WHERE game = 'quiz'), 0))::int AS quiz
    FROM (
      SELECT DISTINCT ON ("discordUserId", day, game) "discordUserId", day, game, score
      FROM "DailyResult" WHERE "discordUserId" = ANY(${ids}::text[])
      ORDER BY "discordUserId", day, game, "createdAt"
    ) d
    GROUP BY 1`;
  for (const r of daily) Object.assign(get(r.id), { plays: r.plays, quickSolves: r.quick, quizRight: r.quiz });

  // Capped per author and UTC day: a farm of alt accounts earns little.
  const lfg = await db().$queryRaw<{ id: string; groups: number }[]>`
    SELECT "authorId" AS id, (sum(LEAST(n, ${XP.lfgPerDay})))::int AS groups
    FROM (SELECT "authorId", date("createdAt") AS d, count(*) AS n FROM "LfgCredit" WHERE "authorId" = ANY(${ids}::text[]) GROUP BY 1, 2) c
    GROUP BY 1`;
  for (const r of lfg) get(r.id).lfgGroups = r.groups;

  const [predictions, entries, wins] = await Promise.all([
    db().prediction.findMany({
      where: { discordUserId: { in: ids }, match: { winner: { not: null }, void: false } },
      select: { discordUserId: true, pick: true, scoreA: true, scoreB: true, match: { select: { winner: true, scoreA: true, scoreB: true } } },
    }),
    db().weeklyChallengeEntry.groupBy({ by: ["discordUserId"], where: { discordUserId: { in: ids } }, _count: { _all: true } }),
    db().weeklyChallenge.groupBy({ by: ["winnerId"], where: { winnerId: { in: ids } }, _count: { _all: true } }),
  ]);
  for (const p of predictions) {
    const s = score({ pick: p.pick as Side, scoreA: p.scoreA, scoreB: p.scoreB }, { winner: p.match.winner as Side, scoreA: p.match.scoreA, scoreB: p.match.scoreB });
    const a = get(p.discordUserId);
    if (s.correct) a.predictions += 1;
    if (s.exact) a.exactScores += 1;
  }
  for (const r of entries) get(r.discordUserId).challengeEntries = r._count._all;
  for (const r of wins) if (r.winnerId) get(r.winnerId).challengeWins = r._count._all;
  return out;
}

export async function levelsOf(ids: string[]): Promise<Map<string, LevelView>> {
  return new Map([...(await activities(ids))].map(([id, a]) => [id, levelOf(xpOf(a))]));
}

/**
 * The members a server knows through its activity: daily games played
 * there, `/lfg` groups there and, in the bot's own server (`home`), the
 * predictions and weekly challenges that only exist there.
 */
export async function guildUsers(guildId: string, home: boolean, among?: string[]): Promise<string[]> {
  const only = among ? { in: among } : undefined;
  const [daily, lfg, predictions, entries] = await Promise.all([
    db().dailyResult.findMany({ where: { guildId, discordUserId: only }, distinct: ["discordUserId"], select: { discordUserId: true }, take: BOARD_POOL }),
    db().lfgCredit.findMany({ where: { guildId, authorId: only }, distinct: ["authorId"], select: { authorId: true }, take: BOARD_POOL }),
    home ? db().prediction.findMany({ where: { discordUserId: only }, distinct: ["discordUserId"], select: { discordUserId: true }, take: BOARD_POOL }) : [],
    home ? db().weeklyChallengeEntry.findMany({ where: { discordUserId: only }, distinct: ["discordUserId"], select: { discordUserId: true }, take: BOARD_POOL }) : [],
  ]);
  return unique([...daily.map((r) => r.discordUserId), ...lfg.map((r) => r.authorId), ...predictions.map((r) => r.discordUserId), ...entries.map((r) => r.discordUserId)]);
}

// ─────────────────────────────────────────────────────────────
// Reads for /profile and /levels
// ─────────────────────────────────────────────────────────────

export interface MemberActivity extends LevelView {
  streak: { days: number; playedToday: boolean };
  reminders: boolean;
}

async function playedDays(userId: string, day: string): Promise<string[]> {
  const rows = await db().dailyResult.findMany({
    where: { discordUserId: userId, day: { gte: shiftDay(day, -STREAK_DAYS), lte: day } },
    distinct: ["day"],
    select: { day: true },
  });
  return rows.map((r) => r.day);
}

export async function memberActivity(userId: string, now: Date): Promise<MemberActivity> {
  const day = today(now);
  const [levels, days, reminder] = await Promise.all([
    levelsOf([userId]),
    playedDays(userId, day),
    db().streakReminder.findUnique({ where: { discordUserId: userId }, select: { optOut: true } }),
  ]);
  return { ...levels.get(userId)!, streak: currentStreak(days, day), reminders: !reminder?.optOut };
}

export interface BoardEntry {
  rank: number;
  discordUserId: string;
  level: number;
  xp: number;
}

/** A server's members by XP; `me` is the asker's place, also when outside the top. */
export async function levelBoard(guildId: string, home: boolean, userId: string, size = BOARD_SIZE): Promise<{ entries: BoardEntry[]; me: BoardEntry | null; members: number }> {
  const ids = await guildUsers(guildId, home);
  const levels = await levelsOf(ids);
  const ranked = [...levels]
    .filter(([, l]) => l.xp > 0)
    .sort((a, b) => b[1].xp - a[1].xp || (a[0] < b[0] ? -1 : 1))
    .map(([id, l], i) => ({ rank: i + 1, discordUserId: id, level: l.level, xp: l.xp }));
  return { entries: ranked.slice(0, size), me: ranked.find((e) => e.discordUserId === userId) ?? null, members: ranked.length };
}

// ─────────────────────────────────────────────────────────────
// Level-ups
// ─────────────────────────────────────────────────────────────

export interface LevelGuild {
  guildId: string;
  channelId: string | null;
  /** `{ milestone: roleId }` remembered for this server. */
  roles: Record<string, string>;
}

export interface LevelChange {
  guildId: string;
  discordUserId: string;
  level: number;
  milestone: number;
  /** False the first time a member is seen in a server: the role is given, nothing is posted. */
  announce: boolean;
}

export function levelRoles(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>).filter(
      (e): e is [string, string] => (MILESTONES as readonly number[]).includes(Number(e[0])) && typeof e[1] === "string" && /^\d{17,20}$/.test(e[1]),
    ),
  );
}

/** Members with something new to count lately: only they can have levelled up. */
async function recentUsers(now: Date): Promise<string[]> {
  const day = today(now);
  const since = (days: number) => new Date(now.getTime() - days * 86_400_000);
  const [daily, predictions, lfg, entries, wins] = await Promise.all([
    db().dailyResult.findMany({ where: { day: { gte: shiftDay(day, -1) } }, distinct: ["discordUserId"], select: { discordUserId: true }, take: RECENT_MAX }),
    db().prediction.findMany({ where: { match: { winner: { not: null }, startsAt: { gte: since(3) } } }, distinct: ["discordUserId"], select: { discordUserId: true }, take: RECENT_MAX }),
    db().lfgCredit.findMany({ where: { createdAt: { gte: since(1) } }, select: { authorId: true }, take: RECENT_MAX }),
    db().weeklyChallengeEntry.findMany({ where: { postedAt: { gte: since(8) } }, select: { discordUserId: true }, take: RECENT_MAX }),
    db().weeklyChallenge.findMany({ where: { closedAt: { gte: since(2) }, winnerId: { not: null } }, select: { winnerId: true } }),
  ]);
  return unique([
    ...daily.map((r) => r.discordUserId),
    ...predictions.map((r) => r.discordUserId),
    ...lfg.map((r) => r.authorId),
    ...entries.map((r) => r.discordUserId),
    ...wins.flatMap((r) => (r.winnerId ? [r.winnerId] : [])),
  ]).slice(0, RECENT_MAX);
}

/**
 * One round: the servers with levels on, and the members who reached a
 * new milestone in one of them, each claimed (a lease) before it is handed
 * to the bot. `home`: the bot's own server.
 */
export async function levelSync(home: string | null, now: Date): Promise<{ guilds: LevelGuild[]; changes: LevelChange[] }> {
  const settings = await db().guildSettings.findMany({
    where: { levelsOn: true, guild: { leftAt: null } },
    select: { guildId: true, levelUpChannelId: true, levelRoles: true },
  });
  const guilds = settings.map((s) => ({ guildId: s.guildId, channelId: s.levelUpChannelId, roles: levelRoles(s.levelRoles) }));
  if (!guilds.length) return { guilds, changes: [] };
  const levels = await levelsOf(await recentUsers(now));
  const ranked = [...levels].filter(([, l]) => l.milestone > 0).map(([id]) => id);
  if (!ranked.length) return { guilds, changes: [] };

  const stored = await db().communityLevel.findMany({
    where: { guildId: { in: guilds.map((g) => g.guildId) }, discordUserId: { in: ranked } },
    select: { guildId: true, discordUserId: true, milestone: true },
  });
  const known = new Map(stored.map((r) => [`${r.guildId}:${r.discordUserId}`, r.milestone]));
  const changes: LevelChange[] = [];
  for (const g of guilds) {
    if (changes.length >= SYNC_MAX) break;
    for (const id of await guildUsers(g.guildId, g.guildId === home, ranked)) {
      if (changes.length >= SYNC_MAX) break;
      const l = levels.get(id)!;
      const was = known.get(`${g.guildId}:${id}`);
      if (was !== undefined && was >= l.milestone) continue;
      if (was === undefined) await db().communityLevel.createMany({ data: [{ guildId: g.guildId, discordUserId: id }], skipDuplicates: true });
      const { count } = await db().communityLevel.updateMany({
        where: { guildId: g.guildId, discordUserId: id, milestone: { lt: l.milestone }, OR: [{ claimUntil: null }, { claimUntil: { lt: now } }] },
        data: { claimUntil: new Date(now.getTime() + LEASE_MS), updatedAt: now },
      });
      if (count === 1) changes.push({ guildId: g.guildId, discordUserId: id, level: l.level, milestone: l.milestone, announce: was !== undefined });
    }
  }
  return { guilds, changes };
}

/** The bot handled the milestone (or gave up on it: a member gone). */
export async function levelDone(guildId: string, userId: string, milestone: number, now: Date): Promise<void> {
  await db().communityLevel.updateMany({ where: { guildId, discordUserId: userId }, data: { milestone, claimUntil: null, updatedAt: now } });
}

/** It failed: tried again next round. */
export async function levelRelease(guildId: string, userId: string): Promise<void> {
  await db().communityLevel.updateMany({ where: { guildId, discordUserId: userId }, data: { claimUntil: null } });
}

/** The level roles of a server, remembered by id. */
export async function rememberLevelRoles(guildId: string, roles: Record<string, string>): Promise<void> {
  const json = levelRoles(roles) as Prisma.InputJsonValue;
  await db().guildSettings.upsert({ where: { guildId }, create: { guildId, levelRoles: json }, update: { levelRoles: json } });
}

// ─────────────────────────────────────────────────────────────
// Streak reminders
// ─────────────────────────────────────────────────────────────

export interface ReminderDue {
  discordUserId: string;
  streak: number;
  /** The server with reminders on the member played in last, and its MLBBdle channel. */
  guildId: string;
  channelId: string | null;
}

/** Members to remind today: a streak long enough, today not played, reminders on and not sent today. */
export async function remindersDue(now: Date): Promise<ReminderDue[]> {
  const day = today(now);
  const guilds = await db().guildSettings.findMany({
    where: { streakRemindersOn: true, guild: { leftAt: null } },
    select: { guildId: true, dailyMlbbdleChannelId: true },
  });
  if (!guilds.length) return [];
  const channels = new Map(guilds.map((g) => [g.guildId, g.dailyMlbbdleChannelId]));

  const yesterday = await db().dailyResult.findMany({ where: { day: shiftDay(day, -1) }, distinct: ["discordUserId"], select: { discordUserId: true }, take: RECENT_MAX });
  let ids = yesterday.map((r) => r.discordUserId);
  if (!ids.length) return [];
  const [played, skipped] = await Promise.all([
    db().dailyResult.findMany({ where: { day, discordUserId: { in: ids } }, distinct: ["discordUserId"], select: { discordUserId: true } }),
    db().streakReminder.findMany({ where: { discordUserId: { in: ids }, OR: [{ optOut: true }, { lastDay: day }] }, select: { discordUserId: true } }),
  ]);
  const out = new Set([...played.map((r) => r.discordUserId), ...skipped.map((r) => r.discordUserId)]);
  ids = ids.filter((id) => !out.has(id));
  if (!ids.length) return [];

  const where = await db().dailyResult.findMany({
    where: { guildId: { in: [...channels.keys()] }, discordUserId: { in: ids }, day: { gte: shiftDay(day, -REMINDER_GUILD_DAYS) } },
    orderBy: { day: "desc" },
    select: { guildId: true, discordUserId: true },
  });
  const guildOf = new Map<string, string>();
  for (const r of where) if (!guildOf.has(r.discordUserId)) guildOf.set(r.discordUserId, r.guildId);
  ids = [...guildOf.keys()];
  if (!ids.length) return [];

  const rows = await db().dailyResult.findMany({
    where: { discordUserId: { in: ids }, day: { gte: shiftDay(day, -STREAK_DAYS), lt: day } },
    distinct: ["discordUserId", "day"],
    select: { discordUserId: true, day: true },
  });
  const days = new Map<string, string[]>();
  for (const r of rows) days.set(r.discordUserId, [...(days.get(r.discordUserId) ?? []), r.day]);
  const due: ReminderDue[] = [];
  for (const id of ids) {
    const streak = needsReminder(days.get(id) ?? [], day);
    const guildId = guildOf.get(id)!;
    if (streak !== null) due.push({ discordUserId: id, streak, guildId, channelId: channels.get(guildId) ?? null });
  }
  return due.sort((a, b) => b.streak - a.streak).slice(0, REMINDERS_MAX);
}

/** Taken before the DM: true once per member and day, never for one who opted out. */
export async function claimReminder(userId: string, day: string, now: Date): Promise<boolean> {
  const { count } = await db().streakReminder.createMany({ data: [{ discordUserId: userId, lastDay: day, updatedAt: now }], skipDuplicates: true });
  if (count === 1) return true;
  const taken = await db().streakReminder.updateMany({
    where: { discordUserId: userId, optOut: false, OR: [{ lastDay: null }, { lastDay: { not: day } }] },
    data: { lastDay: day, updatedAt: now },
  });
  return taken.count === 1;
}

export async function setReminders(userId: string, on: boolean, now: Date): Promise<void> {
  await db().streakReminder.upsert({ where: { discordUserId: userId }, create: { discordUserId: userId, optOut: !on, updatedAt: now }, update: { optOut: !on, updatedAt: now } });
}
