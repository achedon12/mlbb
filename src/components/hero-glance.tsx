"use client";

import Image from "next/image";
import { HeroPortrait } from "@/components/hero-portrait";
import { useRank } from "@/components/rank-picker";
import { BadgeTier } from "@/components/ui";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import type { MeasuredRank } from "@/lib/measured-ranks";
import type { Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * A hero at a glance, under the poster: the answer a search comes for, in a
 * few compact lines. The tier and win rate, the most played build with its
 * emblem, the three heroes it struggles most against and its three best
 * allies, each leading to its section. Role and lane sit on the poster just
 * above. On a phone the poster leaves its big figures out and this block
 * comes before the summary sentences: all of it fits on the first screen,
 * which is as far as most phone visitors read. From `sm` the poster shows the
 * tier again, so the crest here is a phone's only. From `lg` it is one strip,
 * the win rate under the title, build, counters and allies beside. Figures
 * follow the rank picked on the page.
 *
 * What is not measured yet (a hero released days ago) is said in one line,
 * `missing`, rather than shown as empty boxes.
 *
 * The links are plain anchors: the tabs (or, on a phone, the folding
 * sections) listen to the hash and open the right one. A tap is filed in the
 * "Hero page" category as "Glance link", named after the section, or, for
 * the allies, as "Glance allies link".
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

/** The rank's own value, the all-ranks one when the rank has none. */
function atRank<V>(byRank: Partial<Record<MeasuredRank, V[]>>, rank: MeasuredRank): V[] {
  const own = byRank[rank];
  return own && own.length > 0 ? own : (byRank.all ?? []);
}

export function HeroGlance({
  slug,
  winRates,
  tiers,
  build,
  countersByRank,
  alliesByRank,
  missing,
  jumps,
}: {
  slug: string;
  /** The win rate, formatted, rank by rank. */
  winRates: Partial<Record<MeasuredRank, string>>;
  /** The tier, rank by rank. */
  tiers: Partial<Record<MeasuredRank, Tier>>;
  build: GlanceBuild | null;
  /** The heroes that trouble this one most, rank by rank (three at most). */
  countersByRank: Partial<Record<MeasuredRank, GlanceHero[]>>;
  /** The allies this one wins most with, rank by rank (three at most). */
  alliesByRank: Partial<Record<MeasuredRank, GlanceHero[]>>;
  /** What is not measured yet, as a sentence; null when everything is. */
  missing: string | null;
  /** Sections the quick links lead to, in page order. */
  jumps: { id: string; label: string }[];
}) {
  const t = useT();
  const rank = useRank();
  const winRate = winRates[rank] ?? winRates.all;
  const tier = tiers[rank] ?? tiers.all;
  const counters = atRank(countersByRank, rank).slice(0, 3);
  const allies = atRank(alliesByRank, rank).slice(0, 3);
  const has = (id: string) => jumps.some((j) => j.id === id);
  const hasWin = !!winRate && has("stats");
  const hasBuild = !!build && build.items.length > 0 && has("builds");
  const hasCounters = counters.length > 0 && has("counters");
  const hasAllies = allies.length > 0 && has("counters");

  return (
    <section
      aria-labelledby={`glance-${slug}`}
      className={cn(
        "bevel relative border border-night-700/70 bg-night-900/70 px-4 pb-4 pt-2 lg:items-start lg:gap-10 lg:px-6 lg:py-5",
        // From `lg` the strip carries build, counters and allies: nothing to show without them.
        hasBuild || hasCounters || hasAllies ? "lg:flex" : "lg:hidden",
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
          <GlanceLink to="stats" className="group inline-flex min-h-11 items-center gap-2 lg:min-h-0">
            {tier && (
              // The poster shows the tier from `sm` up.
              <span className="inline-flex sm:hidden">
                <span aria-hidden className="inline-flex">
                  <BadgeTier tier={tier} size="sm" />
                </span>
                <span className="sr-only">{t("pages.heroDetail.tier", { p: tier })}, </span>
              </span>
            )}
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
              <span key={`${o.name}-${i}`} className="bevel-sm aspect-square min-w-0 max-w-12 flex-1 bg-night-800 lg:size-12 lg:flex-none">
                {o.image ? (
                  <Image src={o.image} alt={o.name} width={44} height={44} className="size-full object-contain" />
                ) : (
                  <span className="grid size-full place-items-center text-xs text-chalk-500">{i + 1}</span>
                )}
              </span>
            ))}
            {build.emblem?.image && (
              <span className="bevel-sm ml-1 aspect-square min-w-0 max-w-12 flex-1 bg-night-950 ring-1 ring-gold-500/40 lg:ml-2 lg:size-12 lg:flex-none">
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

      {(hasCounters || hasAllies) && (
        <div className="mt-3 grid grid-cols-2 gap-x-4 lg:mt-0 lg:min-w-0 lg:grid-cols-[repeat(2,minmax(0,13rem))] lg:gap-x-10">
          {hasCounters && (
            <GlanceHeroes to="counters" label={t("pages.heroDetail.glance.counteredBy")} heroes={counters} tone="text-blood-400" />
          )}
          {hasAllies && (
            <GlanceHeroes
              to="counters"
              action="Glance allies link"
              label={t("pages.heroDetail.glance.allies")}
              heroes={allies}
              tone="text-azure-400"
            />
          )}
        </div>
      )}

      {missing && (
        <p className="mt-2 text-sm leading-snug text-chalk-400 lg:mt-0 lg:max-w-60 lg:self-center">{missing}</p>
      )}

      {jumps.length > 0 && (
        // The shortcuts are a phone's: from `lg` the tab bar does their job.
        <nav aria-label={t("pages.heroDetail.glance.jump")} className="mt-3 flex flex-wrap gap-2 border-t border-night-800 pt-3 lg:hidden">
          {jumps.map((j) => (
            <GlanceLink
              key={j.id}
              to={j.id}
              className="bevel-sm inline-flex min-h-11 items-center bg-night-800 px-3 font-heading text-sm font-bold uppercase text-gold-400 transition-colors hover:bg-night-700"
            >
              {j.label} →
            </GlanceLink>
          ))}
        </nav>
      )}
    </section>
  );
}

/** Three heroes under a label, the whole block one link to their section. */
function GlanceHeroes({
  to,
  action,
  label,
  heroes,
  tone,
}: {
  to: string;
  action?: string;
  label: string;
  heroes: GlanceHero[];
  tone: string;
}) {
  return (
    <GlanceLink to={to} action={action} className="group block min-w-0">
      <span className="block truncate text-xs uppercase tracking-wide text-chalk-500">{label}</span>
      <span className="mt-1.5 grid gap-1">
        {heroes.map((c) => (
          <span key={c.slug} className="flex min-w-0 items-center gap-1.5">
            <HeroPortrait source={c.portrait} name={c.name} size="mini" decorative />
            <span className={cn("truncate text-sm font-semibold transition-colors group-hover:text-gold-400", tone)}>{c.name}</span>
          </span>
        ))}
      </span>
    </GlanceLink>
  );
}

/**
 * An anchor to a section of the page. When the hash already points there (a
 * second tap), the browser fires no `hashchange`: one is sent by hand, so the
 * tabs still scroll back to it.
 */
function GlanceLink({
  to,
  action = "Glance link",
  className,
  children,
}: {
  to: string;
  /** The event's action in the "Hero page" category. */
  action?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        trackEvent("Hero page", action, to);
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
