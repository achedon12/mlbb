import type { Metadata } from "next";
import Image from "next/image";
import { Star } from "lucide-react";
import Link from "@/components/link";
import { DexSays } from "@/components/mascot";
import { RarityBlade } from "@/components/skins/skin-tile";
import { PageHeader, SectionTitle } from "@/components/ui";
import { LOCALE_INTL, type Locale } from "@/i18n/config";
import { metaPage } from "@/i18n/seo";
import { createT, type T } from "@/i18n/translations";
import { databaseConfigured } from "@/lib/db";
import { anchorsGallery, heroGallery } from "@/lib/hero-skins";
import { rarity } from "@/lib/rarities";
import { diamondPrice, skinsById } from "@/lib/skin-reviews/catalog";
import { formatAverage, MIN_VOTES_RANKED, percent, rankSkins, RATING_MAX, type RankedSkin, type ReviewSummary } from "@/lib/skin-reviews/logic";
import { INDEX_HERO, INDEX_OVERALL, ofHero } from "@/lib/skin-reviews/ranking";
import { allSummaries } from "@/lib/skin-reviews/store";
import type { Hero } from "@/lib/types";
import { plural } from "@/lib/player-format";

/** Rendered per request (votes move); indexable once the ranking has enough entries to be worth a search result. */

export const PATH_TOP_RATED = "/skins/top-rated";
const SHOWN = 50;

export async function readRanking(): Promise<Map<string, ReviewSummary> | null> {
  if (!databaseConfigured()) return null;
  return allSummaries().catch(() => null);
}

export function metaTopRated(locale: Locale, ranked: number, hero?: Hero): Metadata {
  const t = createT(locale);
  const meta = metaPage(locale, {
    title: hero ? t("pages.skinReviews.metaTitleHero", { name: hero.name }) : t("pages.skinReviews.metaTitle"),
    description: hero
      ? t("pages.skinReviews.metaDescriptionHero", { name: hero.name, n: MIN_VOTES_RANKED })
      : t("pages.skinReviews.metaDescription", { n: MIN_VOTES_RANKED }),
    path: hero ? `${PATH_TOP_RATED}/${hero.slug}` : PATH_TOP_RATED,
  });
  return ranked >= (hero ? INDEX_HERO : INDEX_OVERALL) ? meta : { ...meta, robots: { index: false, follow: true } };
}

export function TopRated({ locale, summaries, hero }: { locale: Locale; summaries: ReadonlyMap<string, ReviewSummary> | null; hero?: Hero }) {
  const t = createT(locale);
  const list = summaries ? rankSkins(hero ? ofHero(summaries, hero.slug) : summaries, MIN_VOTES_RANKED, SHOWN) : [];
  const title = hero ? t("pages.skinReviews.titleHero", { name: hero.name }) : t("pages.skinReviews.title");
  const crumbs = [
    { name: t("pages.skins.title"), href: "/skins" },
    ...(hero ? [{ name: t("pages.skinReviews.title"), href: PATH_TOP_RATED }, { name: hero.name }] : [{ name: t("pages.skinReviews.title") }]),
  ];
  // Heroes with at least one ranked skin: their own ranking is a page worth linking.
  const heroes = summaries && !hero ? [...new Set(rankSkins(summaries).map((r) => skinsById.get(r.skinId)!.hero))].sort((a, b) => a.name.localeCompare(b.name, "en")) : [];

  return (
    <>
      <PageHeader title={title} lead={t("pages.skinReviews.lead", { n: MIN_VOTES_RANKED })} crumbs={crumbs} />
      <div className="page-wrap space-y-14 py-10">
        {summaries === null ? (
          <DexSays pose="triste">
            <p role="alert">{t("pages.skinReviews.unavailable")}</p>
          </DexSays>
        ) : list.length === 0 ? (
          <DexSays pose="surpris">
            <p>{t("pages.skinReviews.empty", { n: MIN_VOTES_RANKED })}</p>
            <p className="mt-3">
              <Link href={hero ? `/heroes/${hero.slug}/skins` : "/skins"} className="btn btn-primary">
                {hero ? t("pages.skinReviews.emptyHeroCta", { name: hero.name }) : t("pages.skinReviews.emptyCta")}
              </Link>
            </p>
          </DexSays>
        ) : (
          <section aria-labelledby="ranking-title">
            <SectionTitle id="ranking-title" lead={t("pages.skinReviews.rule", { n: MIN_VOTES_RANKED })}>
              {t("pages.skinReviews.ranking")}
            </SectionTitle>
            <ol className="grid gap-3 md:grid-cols-2">
              {list.map((r, i) => (
                <Row key={r.skinId} entry={r} position={i + 1} t={t} locale={locale} />
              ))}
            </ol>
          </section>
        )}
        {heroes.length > 0 && (
          <nav aria-labelledby="by-hero">
            <h2 id="by-hero" className="type-section text-chalk-100">
              {t("pages.skinReviews.byHero")}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {heroes.map((h) => (
                <li key={h.slug}>
                  <Link href={`${PATH_TOP_RATED}/${h.slug}`} className="text-chalk-300 hover:text-gold-400">
                    {h.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <p className="text-sm text-chalk-400">
          {hero ? (
            <Link href={`/heroes/${hero.slug}/skins`} className="font-semibold text-gold-400 hover:text-gold-300">
              {t("pages.skinReviews.rateHero", { name: hero.name })}
            </Link>
          ) : (
            <Link href="/skins" className="font-semibold text-gold-400 hover:text-gold-300">
              {t("pages.skinReviews.rateAll")}
            </Link>
          )}
        </p>
      </div>
    </>
  );
}

function Row({ entry, position, t, locale }: { entry: RankedSkin; position: number; t: T; locale: Locale }) {
  const { hero, skin } = skinsById.get(entry.skinId)!;
  const g = heroGallery(hero);
  const index = g.skins.findIndex((s) => s.id === skin.id);
  const full = g.skins[index];
  const href = `/heroes/${hero.slug}/skins${index >= 0 ? `#${anchorsGallery(g)[index]}` : ""}`;
  const price = diamondPrice(skin);
  const image = full?.portrait ?? full?.illustration ?? null;
  return (
    <li>
      <Link href={href} className="bevel group flex items-center gap-4 border border-night-800 bg-night-900/60 p-3 hover:border-gold-500/60">
        <span className="score w-10 shrink-0 text-center text-3xl">{position}</span>
        <span className="relative h-20 w-14 shrink-0 overflow-hidden bg-night-800">
          {image && <Image src={image} alt="" fill sizes="56px" className="object-cover object-top" />}
          <RarityBlade color={rarity(skin.rarity).color} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-chalk-100 group-hover:text-gold-300">{skin.name}</span>
          <span className="block text-xs text-chalk-400">{hero.name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-chalk-300">
            <span className="inline-flex items-center gap-1 font-semibold text-chalk-100">
              <Star size={14} aria-hidden className="fill-gold-400 text-gold-400" />
              {t("pages.skinReviewsUI.average", { avg: formatAverage(entry.average, LOCALE_INTL[locale]), max: RATING_MAX })}
            </span>
            <span className="tabular-nums">{t(`pages.skinReviewsUI.votes.${plural(entry.votes, locale)}`, { n: entry.votes })}</span>
            <span>{t("pages.skinReviewsUI.worthItShare", { n: percent(entry.worthIt) })}</span>
            {price !== null && (
              <span className="text-chalk-400">{t("pages.skinReviews.price", { n: new Intl.NumberFormat(LOCALE_INTL[locale]).format(price) })}</span>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
