import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { rankedCount } from "@/lib/skin-reviews/ranking";
import { metaTopRated, readRanking, TopRated } from "./content";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  return metaTopRated(locale, rankedCount(await readRanking()));
}

export default async function TopRatedSkinsPage({ params }: Params) {
  const { locale } = await params;
  return <TopRated locale={locale} summaries={await readRanking()} />;
}
