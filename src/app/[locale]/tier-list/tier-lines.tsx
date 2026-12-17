"use client";

import { ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import { usualIcon } from "@/lib/tier-list-filters";
import { cn } from "@/lib/utils";
import "@/components/meta/meta.css";
import { PeekItem, type LabelsPeek, type PeekData, type PeekDict } from "./tier-peek";

/** Client component for weight: server-rendered rows were sent twice (HTML and RSC data, 300 KB+). */
export interface RowTier {
  slug: string;
  name: string;
  icon?: string | null;
  portrait?: string | null;
  lanes: string;
  win: string;
  ban: string;
  pick: string;
  trend?: { rise: boolean; text: string; description: string };
  weak?: boolean;
  note?: string;
  peek?: PeekData;
}

export interface LabelsTier {
  win: string;
  ban: string;
  pick: string;
  tooFew: string;
}

export function TierLines({
  rows,
  labels,
  dict,
  peekLabels,
}: {
  rows: RowTier[];
  labels: LabelsTier;
  dict?: PeekDict;
  peekLabels?: LabelsPeek;
}) {
  return (
    <ul className="tier-rows meta-lines mt-4 space-y-1.5">
      {rows.map((l) => {
        const icon = l.icon === undefined ? usualIcon(l.slug) : l.icon;
        const line = (
            <Link href={`/heroes/${l.slug}`} className="tier-row" data-track="Hero opened" data-track-name={l.slug}>
              {icon ? (
                // `LightImage`: one address, no srcset, as light as a raw `<img>`.
                <LightImage src={icon} alt="" width={40} height={40} className="tier-row-icon" />
              ) : (
                <span aria-hidden className="tier-row-icon grid place-items-center font-heading text-sm font-bold text-chalk-500">
                  {initials(l.name)}
                </span>
              )}

              <div className="tier-row-identity">
                <span className="tier-row-name">{l.name}</span>
                {l.weak && (
                  <span className="ml-1 text-gold-400" title={labels.tooFew}>
                    *
                  </span>
                )}
                <span className="tier-row-lanes">{l.lanes}</span>
              </div>

              <dl className="tier-row-rates">
                <Rate label={labels.win} value={l.win} trend={l.trend} />
                <Rate label={labels.ban} value={l.ban} />
                <Rate label={labels.pick} value={l.pick} />
              </dl>

              {l.note && <p className="tier-row-note">{l.note}</p>}
              <ChevronRight aria-hidden className="tier-row-go" />
            </Link>
        );
        return l.peek && dict && peekLabels ? (
          <PeekItem
            key={l.slug}
            slug={l.slug}
            name={l.name}
            rates={{ win: l.win, ban: l.ban, pick: l.pick }}
            peek={l.peek}
            dict={dict}
            labels={peekLabels}
            variant="line"
          >
            {line}
          </PeekItem>
        ) : (
          <li key={l.slug}>{line}</li>
        );
      })}
    </ul>
  );
}

function Rate({ label, value, trend }: { label: string; value: string; trend?: RowTier["trend"] }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value}
        {trend && (
          <span className={cn("tier-rate-trend", trend.rise ? "text-azure-400" : "text-blood-400")}>
            <span aria-hidden>
              {trend.rise ? "↑" : "↓"}
              {trend.text}
            </span>
            <span className="sr-only"> {trend.description}</span>
          </span>
        )}
      </dd>
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(/[\s'-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase() ?? "")
    .join("");
}
