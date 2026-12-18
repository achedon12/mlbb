/** No dependency: client components import it without pulling zod or the game data. */

export const RATING_MIN = 1;
export const RATING_MAX = 5;
export const COMMENT_MAX = 280;
/** Below this many votes a skin stays out of the rankings: two fans would otherwise top them. */
export const MIN_VOTES_RANKED = 5;
export const COMMENTS_SHOWN = 3;

export interface ReviewSummary {
  votes: number;
  /** Mean rating, 1-5. */
  average: number;
  /** Share of "worth it" answers, 0-1. */
  worthIt: number;
}

/** One `groupBy` row: the votes of a skin with the same "worth it" answer. */
export interface ReviewGroup {
  skinId: string;
  worthIt: boolean;
  votes: number;
  ratingSum: number;
}

export function combine(groups: readonly ReviewGroup[]): Map<string, ReviewSummary> {
  const totals = new Map<string, { votes: number; sum: number; yes: number }>();
  for (const g of groups) {
    if (g.votes <= 0) continue;
    const t = totals.get(g.skinId) ?? { votes: 0, sum: 0, yes: 0 };
    t.votes += g.votes;
    t.sum += g.ratingSum;
    if (g.worthIt) t.yes += g.votes;
    totals.set(g.skinId, t);
  }
  return new Map([...totals].map(([id, t]) => [id, { votes: t.votes, average: t.sum / t.votes, worthIt: t.yes / t.votes }]));
}

export interface RankedSkin extends ReviewSummary {
  skinId: string;
}

/** Best average first, then the most voted; skins under `minVotes` are left out. */
export function rankSkins(summaries: ReadonlyMap<string, ReviewSummary>, minVotes = MIN_VOTES_RANKED, limit = Infinity): RankedSkin[] {
  return [...summaries]
    .filter(([, s]) => s.votes >= minVotes)
    .map(([skinId, s]) => ({ skinId, ...s }))
    .sort((a, b) => b.average - a.average || b.votes - a.votes || a.skinId.localeCompare(b.skinId))
    .slice(0, limit);
}

/** Shown with one decimal, never rounded up to a 5 it is not. */
export const formatAverage = (average: number, locale: string) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.floor(average * 10) / 10);

export const percent = (share: number) => Math.round(share * 100);

export interface OwnReview {
  rating: number;
  worthIt: boolean;
  comment: string | null;
}

export interface ReviewComment {
  id: number;
  author: string;
  rating: number;
  worthIt: boolean;
  comment: string;
  at: string;
  own: boolean;
}

/** The figures once the viewer's vote is taken back, without reading them again. */
export function withoutVote(s: ReviewSummary, mine: Pick<OwnReview, "rating" | "worthIt">): ReviewSummary | null {
  const votes = s.votes - 1;
  if (votes <= 0) return null;
  return {
    votes,
    average: (s.average * s.votes - mine.rating) / votes,
    worthIt: Math.max(0, (s.worthIt * s.votes - (mine.worthIt ? 1 : 0)) / votes),
  };
}
