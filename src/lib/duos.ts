import duosGenerated from "@/data/game/duos.json";
import type { MeasuredRank } from "./measured-ranks";

/** Only the duos and head-to-head pages read this: the file stays out of other pages. */

export interface Duo {
  slug: string;
  /** In points. */
  advantage: number;
  /** Aligned on STARTS_BUCKETS_DUO (src/lib/pairs.ts); null for an empty bucket. */
  phases?: (number | null)[];
}

export interface DuosRank {
  winRate: number | null;
  best: Duo[];
  worst: Duo[];
}

export type DuosByRank = Partial<Record<MeasuredRank, DuosRank>>;

const D = duosGenerated as unknown as { days?: number; heroes?: Record<string, DuosByRank> };

export const DAYS_DUOS = D.days ?? 30;

export const duos: Record<string, DuosByRank> = D.heroes ?? {};

export const duosOf = (slug: string): DuosByRank => duos[slug] ?? {};
