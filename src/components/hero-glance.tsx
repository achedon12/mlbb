"use client";

import Image from "next/image";
import { HeroPortrait } from "@/components/hero-portrait";
import { useRank } from "@/components/rank-picker";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { cn } from "@/lib/utils";

/**
 * A hero at a glance, under the poster: the answer a search comes for, in a
 * few compact lines. The win rate, the most played build with its emblem
 * and the three heroes it struggles most against, each leading to its
 * section. Role, lane, tier and ban rate sit on the poster just above: they
 * are not repeated, so the page's content starts high on a phone. From
 * `lg` it is one strip, the win rate under the title, build and counters
 * beside. Win rate and counters follow the rank picked on the page.
 *
 * The links are plain anchors: the tabs (or, on a phone, the folding
 * sections) listen to the hash and open the right one. A tap is filed as
 * "Glance link" in the "Hero page" category, named after the section.
 */
export interface GlanceHero {
  slug: string;
  name: string;
  portrait: string | null;
}

export interface GlanceBuild {
  items: { name: string; image: string | null }[];
  emblem: { name: string; image: string | null } | null;
  winRate: string | null;
}

export function HeroGlance({
  slug,
  winRates,
  build,
  countersByRank,
  jumps,
}: {
  slug: string;
  /** The win rate, formatted, rank by rank. */
  winRates: Partial<Record<MeasuredRank, string>>;
  build: GlanceBuild | null;
  /** The heroes that trouble this one most, rank by rank (three at most). */
  countersByRank: Partial<Record<MeasuredRank, GlanceHero[]>>;
  /** Sections the quick links lead to, in page order. */
  jumps: { id: string; label: string }[];
}) {
  const t = useT();
  const rank = useRank();
  const winRate = winRates[rank] ?? winRates.all;
  const counters = countersByRank[rank] ?? countersByRank.all ?? [];
  const hasWin = !!winRate && jumps.some((j) => j.id === "stats");
  const hasBuild = !!build && build.items.length > 0 && jumps.some((j) => j.id === "builds");
  const hasCounters = counters.length > 0 && jumps.some((j) => j.id === "counters");

  return (
    <section
      aria-labelledby={`glance-${slug}`}
      className={cn(
        "bevel relative mt-6 border border-night-700/70 bg-night-900/70 px-4 pb-4 pt-2 lg:items-start lg:gap-10 lg:px-6 lg:py-5",
        // From `lg` the strip only carries build and counters: nothing to show without them.
        hasBuild || hasCounters ? "lg:flex" : "lg:hidden",
      )}
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 lg:min-h-0 lg:w-32 lg:shrink-0 lg:flex-col lg:items-start lg:gap-1.5 lg:pt-0.5">
        <h2
          id={`glance-${slug}`}
          className="text-xs uppercase tracking-wide text-chalk-500 lg:font-heading lg:text-base lg:font-bold lg:text-gold-400"
        >
          {t("pages.heroDetail.glance.title")}
        </h2>
        {hasWin && (
          <GlanceLink to="stats" className="group inline-flex min-h-11 items-center gap-1.5 lg:min-h-0">
            <span className="text-xs uppercase tracking-wide text-chalk-500">{t("pages.heroDetail.glance.win")}</span>
            <span className="font-heading text-xl font-bold tabular-nums leading-none text-gold-400 transition-colors group-hover:text-gold-300">
              {winRate}
              <span className="text-sm">%</span>
            </span>
          </GlanceLink>
        )}
      </div>

      {hasBuild && (
        <GlanceLink to="builds" className="group mt-1 block min-w-0 lg:mt-0 lg:shrink-0">
          <span className="flex items-baseline justify-between gap-2 text-xs text-chalk-500">
            <span className="uppercase tracking-wide">{t("pages.heroDetail.glance.build")}</span>
            {build.winRate && (
              <span className="tabular-nums text-gold-400">{t("pages.heroDetail.glance.buildWin", { rate: build.winRate })}</span>
            )}
          </span>
          <span className="mt-1.5 flex items-center gap-1 lg:gap-1.5">
            {build.items.slice(0, 6).map((o, i) => (
              <span key={`${o.name}-${i}`} className="bevel-sm aspect-square min-w-0 flex-1 bg-night-800 lg:size-12 lg:flex-none">
                {o.image ? (
                  <Image src={o.image} alt={o.name} width={44} height={44} className="size-full object-contain" />
                ) : (
                  <span className="grid size-full place-items-center text-xs text-chalk-500">{i + 1}</span>
                )}
              </span>
            ))}
            {build.emblem?.image && (
              <span className="bevel-sm ml-1 aspect-square min-w-0 flex-1 bg-night-950 ring-1 ring-gold-500/40 lg:ml-2 lg:size-12 lg:flex-none">
                <Image src={build.emblem.image} alt={build.emblem.name} width={44} height={44} className="size-full object-contain p-0.5" />
              </span>
            )}
          </span>
          {build.emblem && (
            <span className="mt-1.5 block truncate text-xs text-chalk-500">
              {t("pages.heroDetail.glance.emblem")} ·{" "}
              <span className="font-semibold text-chalk-200 group-hover:text-gold-400">{build.emblem.name}</span>
            </span>
          )}
        </GlanceLink>
      )}

      {hasCounters && (
        <GlanceLink
          to="counters"
          className="mt-3 flex items-center gap-3 lg:mt-0 lg:min-w-0 lg:flex-1 lg:flex-col lg:items-start lg:gap-1.5"
        >
          <span className="shrink-0 text-xs uppercase tracking-wide text-chalk-500">{t("pages.heroDetail.glance.counteredBy")}</span>
          <span className="flex min-w-0 flex-1 flex-wrap gap-x-3 gap-y-1.5 lg:gap-x-5">
            {counters.slice(0, 3).map((c) => (
              <span key={c.slug} className="flex min-w-0 items-center gap-1.5">
                <HeroPortrait source={c.portrait} name={c.name} size="mini" decorative />
                <span className="truncate font-semibold text-blood-400">{c.name}</span>
              </span>
            ))}
          </span>
        </GlanceLink>
      )}

      {jumps.length > 0 && (
        // The shortcuts are a phone's: from `lg` the tab bar does their job.
        <nav aria-label={t("pages.heroDetail.glance.jump")} className="mt-4 flex flex-wrap gap-2 border-t border-night-800 pt-3 lg:hidden">
          {jumps.map((j) => (
            <GlanceLink
              key={j.id}
              to={j.id}
              className="bevel-sm inline-flex min-h-10 items-center bg-night-800 px-3 font-heading text-sm font-bold uppercase text-gold-400 transition-colors hover:bg-night-700"
            >
              {j.label} →
            </GlanceLink>
          ))}
        </nav>
      )}
    </section>
  );
}

/**
 * An anchor to a section of the page. When the hash already points there (a
 * second tap), the browser fires no `hashchange`: one is sent by hand, so the
 * tabs still scroll back to it.
 */
function GlanceLink({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        trackEvent("Hero page", "Glance link", to);
        if (window.location.hash === `#${to}`) {
          e.preventDefault();
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        }
      }}
    >
      {children}
    </a>
  );
}
