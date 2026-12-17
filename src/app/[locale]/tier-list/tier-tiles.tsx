"use client";

import { ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import { usualPortrait } from "@/components/meta/portraits";
import "@/components/meta/meta.css";
import type { LabelsTier, RowTier } from "./tier-lines";
import { PeekItem, type LabelsPeek, type PeekDict } from "./tier-peek";

/** Client component for the same weight reason as `TierLines`. */
export function TierTiles({
  rows,
  labels,
  start = 0,
  dict,
  peekLabels,
}: {
  rows: RowTier[];
  labels: LabelsTier;
  start?: number;
  dict?: PeekDict;
  peekLabels?: LabelsPeek;
}) {
  return (
    <ul className="tt-grid">
      {rows.map((l, i) => {
        const portrait = l.portrait === undefined ? usualPortrait(l.slug) : l.portrait;
        const card = (
            <Link href={`/heroes/${l.slug}`} className="tt-card" data-track="Hero opened" data-track-name={l.slug}>
              <span className="tt-art">
                {portrait ? (
                  <LightImage src={portrait} alt="" width={100} height={162} immediate={start + i < 6} />
                ) : (
                  <i aria-hidden className="tt-initials">
                    {l.name.slice(0, 2)}
                  </i>
                )}
                <span aria-hidden className="tt-rank">
                  {start + i + 1}
                </span>
              </span>
              <span className="tt-body">
                <span className="tt-name">
                  <span>{l.name}</span>
                  {l.weak && (
                    <span className="tt-weak" title={labels.tooFew}>
                      *
                    </span>
                  )}
                </span>
                <span className="tt-lanes">{l.lanes}</span>
                {l.note && <span className="tt-note">{l.note}</span>}
                <dl className="tt-rates">
                  <div>
                    <dt>{labels.win}</dt>
                    <dd>
                      {l.win}
                      {l.trend && (
                        <span className={`tt-trend ${l.trend.rise ? "is-up" : "is-down"}`}>
                          <span aria-hidden>
                            {l.trend.rise ? "↑" : "↓"}
                            {l.trend.text}
                          </span>
                          <span className="sr-only"> {l.trend.description}</span>
                        </span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{labels.ban}</dt>
                    <dd>{l.ban}</dd>
                  </div>
                  <div>
                    <dt>{labels.pick}</dt>
                    <dd>{l.pick}</dd>
                  </div>
                </dl>
              </span>
              <ChevronRight aria-hidden className="tt-go" />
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
            variant="tile"
          >
            {card}
          </PeekItem>
        ) : (
          <li key={l.slug}>{card}</li>
        );
      })}
    </ul>
  );
}
