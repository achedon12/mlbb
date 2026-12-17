import { notFoundMetadata, withCard } from "@/i18n/seo";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { roleOfSlug, SLUGS_ROLE, pathFilter } from "@/lib/tier-list-filters";
import { metaTierList, TierList } from "../../content";
import { NotFoundPage } from "@/components/not-found-page";

type Params = { params: Promise<{ locale: Locale; role: string }> };

export function generateStaticParams() {
  return Object.values(SLUGS_ROLE).map((role) => ({ role }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, role } = await params;
  const value = roleOfSlug(role);
  if (!value) return notFoundMetadata(locale);
  const filter = { type: "role", value } as const;
  return withCard(metaTierList(locale, "all", filter), locale, pathFilter(filter));
}

export default async function TierListRolePage({ params }: Params) {
  const { locale, role } = await params;
  const value = roleOfSlug(role);
  if (!value) return <NotFoundPage />;
  return <TierList locale={locale} rank="all" filter={{ type: "role", value }} />;
}
