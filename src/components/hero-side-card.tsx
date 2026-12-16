import Link from "@/components/link";
import { ClickTrack } from "@/components/click-track";
import { HeroNext } from "@/components/hero-next";
import { HeroPortrait } from "@/components/hero-portrait";
import { RoleBadge } from "@/components/role-badge";
import { BadgeTier } from "@/components/ui";
import { buildsPlayed, counters, heroesBySlug } from "@/lib/data";
import { duos } from "@/lib/duos";
import { percentage } from "@/lib/freshness";
import { heroGallery } from "@/lib/hero-skins";
import { rateBySlug } from "@/lib/tier-list";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import type { Hero } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The hero's pages, in reading order: only the ones that have something to show. */
function heroPages(h: Hero, t: T): { href: string; label: string }[] {
  const base = `/heroes/${h.slug}`;
  return [
    { href: base, label: t("pages.heroDetail.tab.analysis") },
    ...(buildsPlayed[h.slug] ? [{ href: `${base}#builds`, label: t("pages.heroDetail.tab.builds") }] : []),
    ...(counters[h.slug] ? [{ href: `${base}/counters`, label: t("pages.heroDetail.tab.counters") }] : []),
    ...(duos[h.slug] ? [{ href: `${base}/duos`, label: t("pages.heroDetail.duosShort") }] : []),
    ...(heroGallery(h).total > 0 ? [{ href: `${base}/skins`, label: t("pages.heroDetail.tab.skins") }] : []),
  ];
}

/**
 * The same, under the poster and below `xl`, where the side card has no room:
 * who the page is about and the way to the hero's other pages, in two rows.
 * Half the visitors landing on a sub-page from a search used to leave it
 * without having seen that the hero had a build page.
 */
function HeroSubNav({ slug, locale, current }: { slug: string; locale: Locale; current: string }) {
  const h = heroesBySlug.get(slug);
  if (!h) return null;
  const t = createT(locale);
  const rate = rateBySlug.get(slug);
  return (
    <div className="bevel mt-5 border border-night-700/70 bg-night-900/60 p-3 xl:hidden">
      <Link
        href={`/heroes/${slug}`}
        data-track="Subpage nav"
        data-track-name="sheet"
        className="group flex min-h-11 items-center gap-3"
      >
        <HeroPortrait source={h.images.icon ?? h.images.portrait} name={h.name} size="medium" decorative />
        <span className="min-w-0 flex-1 truncate font-heading text-lg font-bold text-chalk-100 transition-colors group-hover:text-gold-400">
          {h.name}
        </span>
        {rate && (
          <span className="flex shrink-0 items-center gap-2.5 text-sm">
            <BadgeTier tier={rate.tier} />
            <span className="text-right leading-tight">
              <span className="block text-xs text-chalk-500">{t("pages.heroDetail.stat.winRate")}</span>
              <span className="block font-semibold tabular-nums text-chalk-100">{percentage(locale, rate.win)}</span>
            </span>
          </span>
        )}
      </Link>
      <nav aria-label={h.name} className="mt-2.5 border-t border-night-800 pt-2.5">
        <ul className="flex flex-wrap gap-2">
          {heroPages(h, t).map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                aria-current={p.href === current ? "page" : undefined}
                data-track="Subpage nav"
                data-track-name={p.href.split(/[/#]/).slice(3).join("/") || "sheet"}
                className={cn(
                  "bevel-sm inline-flex min-h-11 items-center px-3 font-heading text-sm font-bold uppercase transition-colors",
                  p.href === current ? "bg-gold-500 text-night-950" : "bg-night-800 text-gold-400 hover:bg-night-700",
                )}
              >
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/**
 * The hero's card beside a hero sub-page (counters, duos, skins), from `xl`
 * up: who the page is about, its tier and win rate, and the way to its other
 * pages. The hero page has the full version of it; this one stays sticky
 * while the tables scroll.
 */
export function HeroSideCard({ slug, locale, current }: { slug: string; locale: Locale; current: string }) {
  const h = heroesBySlug.get(slug);
  if (!h) return null;
  const t = createT(locale);
  const rate = rateBySlug.get(slug);
  const pages = heroPages(h, t);

  return (
    <div className="bevel border border-night-700/70 bg-night-900/60 p-4">
      <Link href={`/heroes/${slug}`} className="group flex items-center gap-3">
        <HeroPortrait source={h.images.icon ?? h.images.portrait} name={h.name} size="thumb" decorative />
        <span className="min-w-0">
          <span className="block truncate font-heading text-xl font-bold text-chalk-100 transition-colors group-hover:text-gold-400">
            {h.name}
          </span>
          {h.title && <span className="block truncate text-sm text-gold-400">{h.title}</span>}
        </span>
      </Link>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {h.roles.map((r) => (
          <RoleBadge key={r} role={r} />
        ))}
      </div>
      {rate && (
        <dl className="mt-4 flex items-center gap-4 border-t border-night-800 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <dt className="sr-only">{t("pages.heroDetail.stat.tierList")}</dt>
            <dd>
              <BadgeTier tier={rate.tier} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-chalk-500">{t("pages.heroDetail.stat.winRate")}</dt>
            <dd className="font-semibold tabular-nums text-chalk-100">{percentage(locale, rate.win)}</dd>
          </div>
          <div>
            <dt className="text-xs text-chalk-500">{t("pages.heroDetail.stat.banRate")}</dt>
            <dd className="font-semibold tabular-nums text-chalk-100">{percentage(locale, rate.ban)}</dd>
          </div>
        </dl>
      )}
      <nav aria-label={h.name} className="mt-4 border-t border-night-800 pt-3">
        <ul className="space-y-0.5">
          {pages.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                aria-current={p.href === current ? "page" : undefined}
                data-track="Subpage nav"
                data-track-name={p.href.split(/[/#]/).slice(3).join("/") || "sheet"}
                className={cn(
                  "block rounded-md px-2 py-1.5 text-sm transition-colors",
                  p.href === current ? "bg-night-800 text-gold-400" : "text-chalk-300 hover:bg-night-800/60 hover:text-gold-400",
                )}
              >
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/**
 * Two columns for a hero sub-page from `xl` up: the hero's card on the left,
 * sticky, the page's content beside it. Below, the same links above the
 * content. At every width, the hero's other pages close it, in pictures.
 */
export function HeroSubLayout({
  slug,
  locale,
  current,
  className,
  children,
}: {
  slug: string;
  locale: Locale;
  current: string;
  /** Spacing of the content column. */
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page-wrap xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:items-start xl:gap-10">
      <ClickTrack category="Hero page">
        <aside className="hidden xl:sticky xl:top-24 xl:mt-8 xl:block">
          <HeroSideCard slug={slug} locale={locale} current={current} />
        </aside>
        <div className="min-w-0">
          <HeroSubNav slug={slug} locale={locale} current={current} />
          <div className={className}>{children}</div>
          <HeroNext slug={slug} locale={locale} current={current} />
        </div>
      </ClickTrack>
    </div>
  );
}
