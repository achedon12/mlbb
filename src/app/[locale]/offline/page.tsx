import type { Metadata } from "next";
import { metaLocales } from "@/i18n/seo";
import Link from "@/components/link";
import { WifiOff } from "lucide-react";
import { DexScreen } from "@/components/dex-screen";
import { OfflineHeroes } from "@/components/offline-heroes";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";

/** Cached by the service worker at install, served in place of an unvisited page when offline. */
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return { title: t("pages.offline.title"), alternates: metaLocales(locale, "/offline"), robots: { index: false, follow: false } };
}

export default async function OfflinePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = createT(locale);
  return (
    <DexScreen
      figure="Off"
      pose="dodo"
      title={t("pages.offline.title")}
      text={t("pages.offline.text")}
      line={t("pages.offline.dexLine")}
      actions={
        <Link href={`/${locale}`} className="btn btn-primary">
          <WifiOff size={17} aria-hidden />
          {t("pages.offline.home")}
        </Link>
      }
    >
      <OfflineHeroes locale={locale} label={t("pages.offline.heroes")} />
    </DexScreen>
  );
}
