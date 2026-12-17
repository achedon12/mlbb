import { notFoundMetadata } from "@/i18n/seo";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { RANKS_CLASSES } from "@/lib/tier-list";
import { metaTierList, TierList } from "../content";
import { NotFoundPage } from "@/components/not-found-page";

type Params = { params: Promise<{ locale: Locale; rank: string }> };

const RANKS = RANKS_CLASSES.filter((r) => r !== "all");
const isRank = (r: string): r is MeasuredRank => (RANKS as string[]).includes(r);

// Not frozen: an unknown value would log `NoFallbackError` on every hit; the page renders the 404 itself.
export const dynamicParams = true;

export function generateStaticParams() {
  return RANKS.map((rank) => ({ rank }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, rank } = await params;
  return isRank(rank) ? metaTierList(locale, rank) : notFoundMetadata(locale);
}

export default async function TierListRankPage({ params }: Params) {
  const { locale, rank } = await params;
  if (!isRank(rank)) return <NotFoundPage />;
  return <TierList locale={locale} rank={rank} />;
}
