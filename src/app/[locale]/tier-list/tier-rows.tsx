"use client";

import { LinkChip } from "@/components/chip";
import { ChipActive, FilterBar } from "@/components/filter-bar";

export interface TierRow {
  label: string;
  links: { href: string; name: string; active?: boolean; emblem?: string }[];
}

/** Client component for weight: only labels and addresses travel. Links render at every width for crawlers. */
export function TierRows({ rows, home, children }: { rows: TierRow[]; home: string; children?: React.ReactNode }) {
  const chosen = rows.flatMap((r) => r.links.filter((l) => l.active && l.href !== home));

  return (
    <FilterBar
      content={children}
      active={chosen.map((l) => (
        <ChipActive key={l.href} label={l.name} emblem={l.emblem} href={home} />
      ))}
    >
      {rows.map((r) => (
        <nav key={r.label} aria-label={r.label} className="flex flex-wrap items-center gap-2">
          <span aria-hidden className="filter-legend mr-1 shrink-0 text-xs uppercase tracking-wide text-chalk-500 sm:w-20">
            {r.label}
          </span>
          {r.links.map((l) => (
            <LinkChip key={l.href} href={l.href} label={l.name} current={l.active} emblem={l.emblem} />
          ))}
        </nav>
      ))}
    </FilterBar>
  );
}
