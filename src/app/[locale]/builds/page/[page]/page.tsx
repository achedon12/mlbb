import { notFoundMetadata } from "@/i18n/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { readPage } from "@/lib/pager";
import { CommunityBuilds, metaBuilds } from "../../content";

/** The page count grows with contributions: a page past the end shows the last one. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale; page: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, page } = await params;
  const n = readPage(page, Number.MAX_SAFE_INTEGER);
  return n ? metaBuilds(locale, n) : notFoundMetadata(locale);
}

export default async function CommunityBuildsPagePage({ params }: Params) {
  const { locale, page } = await params;
  const n = readPage(page, Number.MAX_SAFE_INTEGER);
  if (!n) notFound();
  return <CommunityBuilds locale={locale} page={n} />;
}
