import type { Metadata } from "next";
import { NotFoundPage } from "@/components/not-found-page";
import type { Locale } from "@/i18n/config";
import { notFoundMetadata } from "@/i18n/seo";
import { heroesBySlug } from "@/lib/data";
import { heroGallery } from "@/lib/hero-skins";
import { rankedCount } from "@/lib/skin-reviews/ranking";
import { metaTopRated, readRanking, TopRated } from "../content";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale; hero: string }> };

const heroOf = (slug: string) => {
  const h = heroesBySlug.get(slug);
  return h && heroGallery(h).skins.length > 0 ? h : undefined;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, hero: slug } = await params;
  const hero = heroOf(slug);
  if (!hero) return notFoundMetadata(locale);
  return metaTopRated(locale, rankedCount(await readRanking(), hero.slug), hero);
}

export default async function TopRatedHeroSkinsPage({ params }: Params) {
  const { locale, hero: slug } = await params;
  const hero = heroOf(slug);
  if (!hero) return <NotFoundPage />;
  return <TopRated locale={locale} summaries={await readRanking()} hero={hero} />;
}
