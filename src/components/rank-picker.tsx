"use client";

import { createContext, useContext, useState } from "react";
import { useT } from "@/i18n/provider";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { FilterGroup, Chip } from "@/components/chip";
import { imageRank } from "@/lib/emblems";
import { usualIcon } from "@/lib/tier-list-filters";

/** Heroes cited by the rank-driven blocks, by slug; `icon` only when it is not the usual address. */
export type CitedHeroes = Record<string, { name: string; icon?: string | null }>;

export interface CitedHero {
  slug: string;
  name: string;
  portrait: string | null;
}

/** A single rank state drives every rate and counter of the hero page. */
interface Context {
  rank: MeasuredRank;
  setRank: (rank: MeasuredRank) => void;
  ranks: MeasuredRank[];
  heroes: CitedHeroes;
}

const RankContext = createContext<Context | null>(null);

/** `heroes` names the heroes of every rank once, so the per-rank lists only carry slugs. */
export function RankProvider({
  ranks,
  heroes = {},
  children,
}: {
  ranks: MeasuredRank[];
  heroes?: CitedHeroes;
  children: React.ReactNode;
}) {
  const [rank, setRank] = useState<MeasuredRank>(ranks[0] ?? "all");
  return (
    <RankContext.Provider value={{ rank, setRank, ranks, heroes }}>{children}</RankContext.Provider>
  );
}

/** Outside a hero page, no picker: everything reads across all ranks. */
export function useRank(): MeasuredRank {
  return useContext(RankContext)?.rank ?? "all";
}

/** Resolves a cited slug to its name and portrait. */
export function useCitedHero(): (slug: string) => CitedHero {
  const heroes = useContext(RankContext)?.heroes;
  return (slug) => {
    const known = heroes?.[slug];
    return { slug, name: known?.name ?? slug, portrait: known?.icon === undefined ? usualIcon(slug) : known.icon };
  };
}

export function RankPicker({ className }: { className?: string }) {
  const context = useContext(RankContext);
  if (!context || context.ranks.length < 2) return null;
  return <ChoiceRank ranks={context.ranks} rank={context.rank} onChange={context.setRank} className={className} />;
}

/** Rank chips, stateless: the hero page drives them through its context, a tool through its own. */
export function ChoiceRank({
  ranks,
  rank,
  onChange,
  className,
}: {
  ranks: readonly MeasuredRank[];
  rank: MeasuredRank;
  onChange: (rank: MeasuredRank) => void;
  className?: string;
}) {
  const t = useT();
  return (
    <FilterGroup legend={t("measuredRanks.label")} widthLegend="" className={className}>
      {ranks.map((r) => (
        <Chip key={r} active={r === rank} emblem={imageRank(r) ?? undefined} onClick={() => onChange(r)}>
          {t(`measuredRanks.${r}`)}
        </Chip>
      ))}
    </FilterGroup>
  );
}

/** Value that follows the chosen rank, or the all-ranks measurement as a fallback. */
export function ValueByRank({ values }: { values: Partial<Record<MeasuredRank, string>> }) {
  const rank = useRank();
  return <>{values[rank] ?? values.all ?? null}</>;
}
