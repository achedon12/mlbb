import { notFoundMetadata } from "@/i18n/seo";
import type { Metadata } from "next";
import { ExtendMessages } from "@/i18n/provider";
import type { Locale } from "@/i18n/config";
import { messagesPage } from "@/i18n/translations";
import { readPage } from "@/lib/pager";
import { isRank, metaStatistics, pagesStatistics, Statistics } from "../../../content";
import { NotFoundPage } from "@/components/not-found-page";

type Params = { params: Promise<{ locale: Locale; rank: string; page: string }> };

// Not frozen: an unknown value would log `NoFallbackError` on every hit; the page renders the 404 itself.
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, rank, page } = await params;
  if (!isRank(rank)) return notFoundMetadata(locale);
  const n = readPage(page, pagesStatistics(rank));
  return n ? metaStatistics(locale, rank, n) : notFoundMetadata(locale);
}

export default async function RankStatisticsPagePage({ params }: Params) {
  const { locale, rank, page } = await params;
  if (!isRank(rank)) return <NotFoundPage />;
  const n = readPage(page, pagesStatistics(rank));
  if (!n) return <NotFoundPage />;
  return (
    <ExtendMessages messages={messagesPage(locale, ["pages.heroesList", "pages.statisticsTable"])}>
      <Statistics locale={locale} rank={rank} page={n} />
    </ExtendMessages>
  );
}
