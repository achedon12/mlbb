import { db } from "@/lib/db";
import { heroesBySlug } from "@/lib/data";
import type { Prisma } from "@/generated/prisma/client";
import type { Lane } from "@/lib/types";
import { MAX_PICKS, parisMonth, tallyTierVotes, type TierResults } from "./tier-vote";

/**
 * The tier list vote and weekly challenge in Postgres, for the bot's routes
 * (`/api/bot/community/tier-vote`, `/challenge`). The vote is one per month
 * for every server (each gets its own posts); a challenge is one per server
 * and week.
 *
 * A post is claimed before the bot makes it (`claimUntil`, a lease), and
 * marked done with its ids after: a restart, or both site slots during a
 * deployment, never post twice. A lease left by a bot that died runs out.
 */

const LEASE_MS = 10 * 60_000;
/** The challenge ids remembered to avoid repeats. */
const RECENT_WEEKS = 30;

// ─────────────────────────────────────────────────────────────
// Tier list vote
// ─────────────────────────────────────────────────────────────

export type PicksAnswer = { status: "ok" | "closed" | "invalid"; heroes: string[] };

/** Whether a month still takes votes: the current Paris month, not closed. */
async function voteOpen(month: string, now: Date): Promise<boolean> {
  if (month !== parisMonth(now)) return false;
  const row = await db().communityTierMonth.findUnique({ where: { month }, select: { closedAt: true } });
  return !row?.closedAt;
}

export async function picksOf(month: string, discordUserId: string, lane: Lane, now: Date): Promise<PicksAnswer> {
  const row = await db().communityTierVote.findUnique({ where: { month_discordUserId_lane: { month, discordUserId, lane } }, select: { heroes: true } });
  return { status: (await voteOpen(month, now)) ? "ok" : "closed", heroes: row?.heroes ?? [] };
}

/** Saves a member's picks for a lane (none: the lane's vote withdrawn). */
export async function saveVote(month: string, member: { discordUserId: string; discordUserName: string }, lane: Lane, heroes: string[], now: Date): Promise<PicksAnswer> {
  const unique = [...new Set(heroes)];
  if (unique.length > MAX_PICKS || unique.some((slug) => !heroesBySlug.get(slug)?.lanes.includes(lane))) return { status: "invalid", heroes: [] };
  if (!(await voteOpen(month, now))) return { status: "closed", heroes: [] };
  const key = { month_discordUserId_lane: { month, discordUserId: member.discordUserId, lane } };
  if (!unique.length) {
    await db().communityTierVote.deleteMany({ where: { month, discordUserId: member.discordUserId, lane } });
  } else {
    await db().communityTierVote.upsert({
      where: key,
      create: { month, discordUserId: member.discordUserId, discordUserName: member.discordUserName, lane, heroes: unique, updatedAt: now },
      update: { discordUserName: member.discordUserName, heroes: unique, updatedAt: now },
    });
  }
  return { status: "ok", heroes: unique };
}

/** A server's posts for the month; null before its first claim. */
export async function monthState(month: string, guildId: string) {
  const row = await db().communityTierPost.findUnique({ where: { month_guildId: { month, guildId } } });
  if (!row) return null;
  return { month, channelId: row.channelId, messageId: row.messageId, opened: Boolean(row.openedAt), closed: Boolean(row.closedAt) };
}

/** Claims a server's vote post (`open`) or results post (`close`) for the month; false when done or held. */
export async function claimMonth(month: string, step: "open" | "close", now: Date, guildId: string): Promise<boolean> {
  await db().communityTierMonth.createMany({ data: [{ month }], skipDuplicates: true });
  await db().communityTierPost.createMany({ data: [{ month, guildId }], skipDuplicates: true });
  const free: Prisma.CommunityTierPostWhereInput = { OR: [{ claimUntil: null }, { claimUntil: { lt: now } }] };
  const where: Prisma.CommunityTierPostWhereInput =
    step === "open" ? { month, guildId, openedAt: null, ...free } : { month, guildId, openedAt: { not: null }, closedAt: null, ...free };
  const { count } = await db().communityTierPost.updateMany({ where, data: { claimUntil: new Date(now.getTime() + LEASE_MS) } });
  return count === 1;
}

export async function releaseMonth(month: string, guildId: string): Promise<void> {
  await db().communityTierPost.updateMany({ where: { month, guildId }, data: { claimUntil: null } });
}

export async function markOpened(month: string, guildId: string, channelId: string, messageId: string, now: Date): Promise<void> {
  await db().communityTierPost.update({ where: { month_guildId: { month, guildId } }, data: { channelId, messageId, openedAt: now, claimUntil: null } });
}

const nameOf = (slug: string) => heroesBySlug.get(slug)?.name;

/**
 * The month's tier list from its votes, computed once and stored on the
 * month, which stops taking votes: every server posts the same results.
 */
export async function computeResults(month: string, now: Date): Promise<TierResults> {
  const stored = await db().communityTierMonth.findUnique({ where: { month }, select: { results: true, closedAt: true } });
  if (stored?.closedAt && stored.results) return stored.results as unknown as TierResults;
  const rows = await db().communityTierVote.findMany({ where: { month }, select: { discordUserId: true, lane: true, heroes: true } });
  const results = tallyTierVotes(month, rows, nameOf);
  const data = { results: results as unknown as Prisma.InputJsonValue, voters: results.voters, closedAt: now };
  await db().communityTierMonth.upsert({ where: { month }, create: { month, ...data }, update: data });
  return results;
}

export async function markClosed(month: string, guildId: string, messageId: string | null, now: Date): Promise<void> {
  await db().communityTierPost.update({ where: { month_guildId: { month, guildId } }, data: { resultsMessageId: messageId, closedAt: now, claimUntil: null } });
}

/** The latest published community tier list, for the site's page; null when none yet. */
export async function latestResults(): Promise<TierResults | null> {
  const row = await db().communityTierMonth.findFirst({
    where: { closedAt: { not: null }, voters: { gt: 0 } },
    orderBy: { month: "desc" },
    select: { results: true },
  });
  return (row?.results as unknown as TierResults | null) ?? null;
}

// ─────────────────────────────────────────────────────────────
// Weekly challenge
// ─────────────────────────────────────────────────────────────

export async function challengeState(week: string, guildId: string) {
  const [row, recent, role, entries] = await Promise.all([
    db().weeklyChallenge.findUnique({ where: { guildId_week: { guildId, week } } }),
    db().weeklyChallenge.findMany({ where: { guildId, week: { lt: week }, challengeId: { not: null } }, orderBy: { week: "desc" }, take: RECENT_WEEKS, select: { challengeId: true } }),
    db().weeklyChallenge.findFirst({ where: { guildId, closedAt: { not: null }, roleId: { not: null } }, orderBy: { week: "desc" }, select: { roleId: true, holderId: true } }),
    db().weeklyChallengeEntry.findMany({ where: { guildId, week }, orderBy: { postedAt: "asc" } }),
  ]);
  return {
    week: row
      ? {
          week,
          challengeId: row.challengeId,
          channelId: row.channelId,
          messageId: row.messageId,
          threadId: row.threadId,
          lastMessageId: row.lastMessageId,
          opened: Boolean(row.openedAt),
          closed: Boolean(row.closedAt),
        }
      : null,
    recent: recent.flatMap((r) => (r.challengeId ? [r.challengeId] : [])),
    role: { roleId: role?.roleId ?? null, holderId: role?.holderId ?? null },
    entries: entries.map((e) => ({ discordUserId: e.discordUserId, discordUserName: e.discordUserName, messageId: e.messageId, postedAt: e.postedAt.toISOString() })),
  };
}

export async function claimWeek(week: string, step: "open" | "close", now: Date, guildId: string): Promise<boolean> {
  await db().weeklyChallenge.createMany({ data: [{ guildId, week }], skipDuplicates: true });
  const free: Prisma.WeeklyChallengeWhereInput = { OR: [{ claimUntil: null }, { claimUntil: { lt: now } }] };
  const where: Prisma.WeeklyChallengeWhereInput =
    step === "open" ? { guildId, week, openedAt: null, ...free } : { guildId, week, openedAt: { not: null }, closedAt: null, ...free };
  const { count } = await db().weeklyChallenge.updateMany({ where, data: { claimUntil: new Date(now.getTime() + LEASE_MS) } });
  return count === 1;
}

export async function releaseWeek(week: string, guildId: string): Promise<void> {
  await db().weeklyChallenge.updateMany({ where: { guildId, week }, data: { claimUntil: null } });
}

export async function markWeekOpened(
  week: string,
  guildId: string,
  data: { challengeId: string; channelId: string; messageId: string; threadId: string | null },
  now: Date,
): Promise<void> {
  await db().weeklyChallenge.update({ where: { guildId_week: { guildId, week } }, data: { ...data, openedAt: now, claimUntil: null } });
}

/** Records new entries (a member already in keeps their first); returns the message ids taken. */
export async function addEntries(
  week: string,
  guildId: string,
  entries: { discordUserId: string; discordUserName: string; messageId: string; postedAt: string }[],
  lastMessageId: string | null,
): Promise<string[]> {
  const known = await db().weeklyChallengeEntry.findMany({
    where: { OR: [{ guildId, week, discordUserId: { in: entries.map((e) => e.discordUserId) } }, { messageId: { in: entries.map((e) => e.messageId) } }] },
    select: { guildId: true, week: true, discordUserId: true, messageId: true },
  });
  const users = new Set(known.filter((k) => k.week === week && k.guildId === guildId).map((k) => k.discordUserId));
  const messages = new Set(known.map((k) => k.messageId));
  const fresh = entries.filter((e, i) => !users.has(e.discordUserId) && !messages.has(e.messageId) && entries.findIndex((x) => x.discordUserId === e.discordUserId) === i);
  if (fresh.length) {
    await db().weeklyChallengeEntry.createMany({
      data: fresh.map((e) => ({ guildId, week, discordUserId: e.discordUserId, discordUserName: e.discordUserName, messageId: e.messageId, postedAt: new Date(e.postedAt) })),
      skipDuplicates: true,
    });
  }
  if (lastMessageId) await db().weeklyChallenge.updateMany({ where: { guildId, week }, data: { lastMessageId } });
  return fresh.map((e) => e.messageId);
}

export async function markWeekClosed(
  week: string,
  guildId: string,
  data: { votes: { messageId: string; votes: number }[]; winner: { discordUserId: string; messageId: string; votes: number } | null; roleId: string | null; holderId: string | null },
  now: Date,
): Promise<void> {
  await db().$transaction([
    ...data.votes.map((v) => db().weeklyChallengeEntry.updateMany({ where: { guildId, week, messageId: v.messageId }, data: { votes: v.votes } })),
    db().weeklyChallenge.update({
      where: { guildId_week: { guildId, week } },
      data: {
        closedAt: now,
        claimUntil: null,
        winnerId: data.winner?.discordUserId ?? null,
        winnerMessageId: data.winner?.messageId ?? null,
        winnerVotes: data.winner?.votes ?? null,
        roleId: data.roleId,
        holderId: data.holderId,
      },
    }),
  ]);
}
