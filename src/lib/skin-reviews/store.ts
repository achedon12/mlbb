import { db } from "@/lib/db";
import { isBanned } from "@/lib/community/constants";
import { screenText, type FilterVerdict } from "@/lib/community/filter";
import type { Author } from "@/lib/community/store";
import { skinsById } from "./catalog";
import type { ReviewInput } from "./input";
import { combine, COMMENTS_SHOWN, type OwnReview, type ReviewComment, type ReviewSummary } from "./logic";

async function summaries(where: { hero?: string; skinId?: string }): Promise<Map<string, ReviewSummary>> {
  const groups = await db().skinReview.groupBy({
    by: ["skinId", "worthIt"],
    where,
    _count: { _all: true },
    _sum: { rating: true },
  });
  return combine(groups.map((g) => ({ skinId: g.skinId, worthIt: g.worthIt, votes: g._count._all, ratingSum: g._sum.rating ?? 0 })));
}

export const allSummaries = () => summaries({});
export const heroSummaries = (hero: string) => summaries({ hero });

/** A hero's figures, the viewer's own reviews and the latest visible comments of each skin. */
export async function heroReviews(hero: string, viewer: string | null) {
  const [figures, mine, latest] = await Promise.all([
    heroSummaries(hero),
    viewer ? db().skinReview.findMany({ where: { hero, accountId: viewer }, select: { skinId: true, rating: true, worthIt: true, comment: true } }) : [],
    db().skinReview.findMany({
      where: { hero, comment: { not: null }, hiddenAt: null },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: { id: true, skinId: true, accountId: true, authorName: true, rating: true, worthIt: true, comment: true, updatedAt: true },
    }),
  ]);
  const comments: Record<string, ReviewComment[]> = {};
  for (const r of latest) {
    const list = (comments[r.skinId] ??= []);
    if (list.length >= COMMENTS_SHOWN) continue;
    list.push({ id: r.id, author: r.authorName, rating: r.rating, worthIt: r.worthIt, comment: r.comment!, at: r.updatedAt.toISOString(), own: r.accountId === viewer });
  }
  return {
    summaries: Object.fromEntries(figures),
    mine: Object.fromEntries(mine.map((m) => [m.skinId, { rating: m.rating, worthIt: m.worthIt, comment: m.comment } satisfies OwnReview])),
    comments,
  };
}

export type SaveResult = { ok: true; summary: ReviewSummary } | { ok: false; reason: "unknown" | "banned" | Exclude<FilterVerdict, "ok"> };

/**
 * One review per account and skin: a second call changes it. A comment a moderator hid stays hidden
 * through later edits.
 */
export async function saveReview(input: ReviewInput, author: Author, now = Date.now()): Promise<SaveResult> {
  const entry = skinsById.get(input.skinId);
  if (!entry) return { ok: false, reason: "unknown" };
  const member = await db().communityMember.upsert({
    where: { accountId: author.id },
    create: { accountId: author.id, name: author.name, provider: author.provider ?? "game", firstSeenAt: new Date(now) },
    update: { name: author.name },
  });
  if (isBanned(member, now)) return { ok: false, reason: "banned" };
  if (input.comment) {
    const verdict = screenText(input.comment, { newAccount: true });
    if (verdict !== "ok") return { ok: false, reason: verdict };
  }
  const at = new Date(now);
  const data = { rating: input.rating, worthIt: input.worthIt, comment: input.comment, authorName: author.name, updatedAt: at };
  await db().skinReview.upsert({
    where: { skinId_accountId: { skinId: input.skinId, accountId: author.id } },
    create: { skinId: input.skinId, hero: entry.hero.slug, accountId: author.id, createdAt: at, ...data },
    update: data,
  });
  const summary = (await summaries({ skinId: input.skinId })).get(input.skinId)!;
  return { ok: true, summary };
}

/**
 * A review whose comment a moderator hid stays: deleting it and posting again would bring the comment back
 * unhidden. Its rating can still be changed (`saveReview` never clears `hiddenAt`).
 */
export async function deleteReview(skinId: string, accountId: string): Promise<"ok" | "unknown" | "hidden"> {
  const removed = await db().skinReview.deleteMany({ where: { skinId, accountId, hiddenAt: null } });
  if (removed.count > 0) return "ok";
  const kept = await db().skinReview.findUnique({ where: { skinId_accountId: { skinId, accountId } }, select: { id: true } });
  return kept ? "hidden" : "unknown";
}
