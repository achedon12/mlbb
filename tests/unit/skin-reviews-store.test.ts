import { beforeEach, describe, expect, it, vi } from "vitest";
import { allHeroes } from "@/lib/data";

type Row = Record<string, unknown>;

/** Just what the review store asks of Prisma, keyed like the real unique index. */
function fakeClient() {
  const reviews: Row[] = [];
  const members: Row[] = [];
  let nextId = 1;
  const pick = (where: Row) => (r: Row) =>
    Object.entries(where).every(([k, v]) => (k === "skinId_accountId" ? r.skinId === (v as Row).skinId && r.accountId === (v as Row).accountId : r[k] === v));
  return {
    reviews,
    communityMember: {
      async upsert({ where, create }: { where: Row; create: Row }) {
        const found = members.find(pick(where));
        if (found) return found;
        const row = { bannedAt: null, banUntil: null, ...create };
        members.push(row);
        return row;
      },
    },
    skinReview: {
      async upsert({ where, create, update }: { where: Row; create: Row; update: Row }) {
        const found = reviews.find(pick(where));
        if (found) return Object.assign(found, update);
        const row = { id: nextId++, hiddenAt: null, ...create };
        reviews.push(row);
        return row;
      },
      async findUnique({ where }: { where: Row }) {
        return reviews.find(pick(where)) ?? null;
      },
      async deleteMany({ where }: { where: Row }) {
        const before = reviews.length;
        for (let i = reviews.length - 1; i >= 0; i--) if (pick(where)(reviews[i])) reviews.splice(i, 1);
        return { count: before - reviews.length };
      },
      async groupBy({ where }: { where: Row }) {
        const rows = reviews.filter(pick(where));
        const keys = [...new Set(rows.map((r) => `${r.skinId}|${r.worthIt}`))];
        return keys.map((k) => {
          const same = rows.filter((r) => `${r.skinId}|${r.worthIt}` === k);
          return { skinId: same[0].skinId, worthIt: same[0].worthIt, _count: { _all: same.length }, _sum: { rating: same.reduce((n, r) => n + (r.rating as number), 0) } };
        });
      },
    },
  };
}

let fake = fakeClient();
vi.mock("@/lib/db", () => ({ databaseConfigured: () => true, db: () => fake }));

const { deleteReview, saveReview } = await import("@/lib/skin-reviews/store");

const skinId = allHeroes.find((h) => h.skins.length > 0)!.skins[0].id;
const AUTHOR = { id: "a".repeat(24), name: "Ling Main", provider: "game" as const };

beforeEach(() => {
  fake = fakeClient();
});

describe("a review whose comment a moderator hid", () => {
  it("cannot be deleted and posted again to bring the comment back", async () => {
    await saveReview({ skinId, rating: 1, worthIt: false, comment: "rude" }, AUTHOR);
    fake.reviews[0].hiddenAt = new Date();

    expect(await deleteReview(skinId, AUTHOR.id)).toBe("hidden");
    expect(fake.reviews).toHaveLength(1);

    await saveReview({ skinId, rating: 2, worthIt: false, comment: "rude again" }, AUTHOR);
    expect(fake.reviews).toHaveLength(1);
    expect(fake.reviews[0].hiddenAt).toBeInstanceOf(Date);
    expect(fake.reviews[0].rating).toBe(2);
  });

  it("leaves a visible review free to be deleted", async () => {
    await saveReview({ skinId, rating: 5, worthIt: true, comment: null }, AUTHOR);
    expect(await deleteReview(skinId, AUTHOR.id)).toBe("ok");
    expect(fake.reviews).toHaveLength(0);
    expect(await deleteReview(skinId, AUTHOR.id)).toBe("unknown");
  });
});
