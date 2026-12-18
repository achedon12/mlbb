import { describe, expect, it } from "vitest";
import { TARGET_KINDS } from "@/lib/community/constants";
import { reportInput } from "@/lib/community/rules";
import { allHeroes } from "@/lib/data";
import { diamondPrice, skinsById } from "@/lib/skin-reviews/catalog";
import { reviewInput } from "@/lib/skin-reviews/input";
import { combine, COMMENT_MAX, formatAverage, MIN_VOTES_RANKED, percent, rankSkins, withoutVote, type ReviewSummary } from "@/lib/skin-reviews/logic";
import { heroesWithRanking, INDEX_HERO, rankedCount } from "@/lib/skin-reviews/ranking";

const someSkin = allHeroes.find((h) => h.skins.length >= 4)!;
const [s1, s2, s3, s4] = someSkin.skins.map((s) => s.id);

describe("combine", () => {
  it("adds up both answers of a skin into one summary", () => {
    const summaries = combine([
      { skinId: "1", worthIt: true, votes: 3, ratingSum: 14 },
      { skinId: "1", worthIt: false, votes: 1, ratingSum: 2 },
      { skinId: "2", worthIt: false, votes: 2, ratingSum: 4 },
    ]);
    expect(summaries.get("1")).toEqual({ votes: 4, average: 4, worthIt: 0.75 });
    expect(summaries.get("2")).toEqual({ votes: 2, average: 2, worthIt: 0 });
  });

  it("ignores empty groups", () => {
    expect(combine([{ skinId: "1", worthIt: true, votes: 0, ratingSum: 0 }]).size).toBe(0);
  });
});

describe("rankSkins", () => {
  const summary = (votes: number, average: number): ReviewSummary => ({ votes, average, worthIt: 0.5 });

  it("leaves out skins under the vote minimum", () => {
    const ranked = rankSkins(new Map([["a", summary(MIN_VOTES_RANKED - 1, 5)], ["b", summary(MIN_VOTES_RANKED, 3)]]));
    expect(ranked.map((r) => r.skinId)).toEqual(["b"]);
  });

  it("orders by average, then by number of votes", () => {
    const ranked = rankSkins(new Map([["a", summary(6, 4)], ["b", summary(20, 4)], ["c", summary(5, 4.5)]]));
    expect(ranked.map((r) => r.skinId)).toEqual(["c", "b", "a"]);
  });

  it("stops at the limit", () => {
    expect(rankSkins(new Map([["a", summary(9, 4)], ["b", summary(9, 3)]]), 5, 1)).toHaveLength(1);
  });
});

describe("withoutVote", () => {
  it("takes one vote back out of the figures", () => {
    const left = withoutVote({ votes: 4, average: 4, worthIt: 0.75 }, { rating: 5, worthIt: true })!;
    expect(left.votes).toBe(3);
    expect(left.average).toBeCloseTo(11 / 3);
    expect(left.worthIt).toBeCloseTo(2 / 3);
  });

  it("leaves nothing when the last vote goes", () => {
    expect(withoutVote({ votes: 1, average: 3, worthIt: 1 }, { rating: 3, worthIt: true })).toBeNull();
  });
});

describe("display", () => {
  it("never rounds an average up to a mark it has not reached", () => {
    expect(formatAverage(4.96, "en-US")).toBe("4.9");
    expect(formatAverage(4, "fr-FR")).toBe("4,0");
    expect(percent(2 / 3)).toBe(67);
  });
});

describe("reviewInput", () => {
  const ok = { skinId: "1091", rating: 4, worthIt: true };

  it("accepts a rating with or without a comment", () => {
    expect(reviewInput.parse(ok)).toEqual({ ...ok, comment: null });
    expect(reviewInput.parse({ ...ok, comment: "  Great   effects  " }).comment).toBe("Great effects");
    expect(reviewInput.parse({ ...ok, comment: "   " }).comment).toBeNull();
  });

  it("refuses ratings out of 1-5, non integers and missing answers", () => {
    for (const rating of [0, 6, 3.5]) expect(reviewInput.safeParse({ ...ok, rating }).success).toBe(false);
    expect(reviewInput.safeParse({ skinId: "1091", rating: 4 }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, worthIt: "yes" }).success).toBe(false);
  });

  it("refuses a malformed skin id and unknown fields", () => {
    expect(reviewInput.safeParse({ ...ok, skinId: "../1" }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, hero: "aamon" }).success).toBe(false);
  });

  it("caps the comment and refuses links", () => {
    expect(reviewInput.safeParse({ ...ok, comment: "a".repeat(COMMENT_MAX) }).success).toBe(true);
    expect(reviewInput.safeParse({ ...ok, comment: "a".repeat(COMMENT_MAX + 1) }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, comment: "cheap at shop.com" }).success).toBe(false);
  });

  it("lets a review comment be reported like other community content", () => {
    expect(TARGET_KINDS).toContain("review");
    expect(reportInput.safeParse({ kind: "review", id: 3, reason: "spam" }).success).toBe(true);
  });
});

describe("catalogue", () => {
  it("finds every skin by its id, with its hero", () => {
    expect(skinsById.get(s1)?.hero.slug).toBe(someSkin.slug);
    expect(skinsById.size).toBe(allHeroes.reduce((n, h) => n + h.skins.length, 0));
  });

  it("gives a diamond price only when the catalogue has a plain number", () => {
    const skin = someSkin.skins[0];
    expect(diamondPrice({ ...skin, price: { dm: "599" } })).toBe(599);
    expect(diamondPrice({ ...skin, price: { bp: "32000" } })).toBeNull();
    expect(diamondPrice({ ...skin, price: { dm: "599 or 899" } })).toBeNull();
  });
});

describe("indexable rankings", () => {
  it("counts a hero once enough of its skins are ranked", () => {
    const ranked = { votes: MIN_VOTES_RANKED, average: 4, worthIt: 1 };
    const summaries = new Map([s1, s2, s3].slice(0, INDEX_HERO).map((id) => [id, ranked] as const));
    summaries.set(s4, { ...ranked, votes: 1 });
    expect(heroesWithRanking(summaries)).toEqual([someSkin.slug]);
    expect(rankedCount(summaries)).toBe(INDEX_HERO);
    expect(rankedCount(summaries, "nobody")).toBe(0);
    expect(rankedCount(null)).toBe(0);
  });
});
