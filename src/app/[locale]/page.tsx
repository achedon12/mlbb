import { serializeJsonLd } from "@/lib/html";
import { HomeBeginner } from "@/components/home/home-beginner";
import { HomeCommunity } from "@/components/home/home-community";
import { HomeDaily } from "@/components/home/home-daily";
import { HomeEsportsStrip } from "@/components/home/home-esports-strip";
import { HomeHero } from "@/components/home/home-hero";
import { HomeJump } from "@/components/home/home-jump";
import { HomeLive } from "@/components/home/home-live";
import { HomeMeta } from "@/components/home/home-meta";
import { HomePatch } from "@/components/home/home-patch";
import { MemberDay } from "@/components/home/member-day";
import { SinceLastVisit } from "@/components/home/since-last-visit";
import { sinceDigest } from "@/lib/since-visit-server";
import { site } from "@/lib/site";
import type { Locale } from "@/i18n/config";
import { LOCALE_HTML, isLocale } from "@/i18n/config";
import { notFound } from "next/navigation";

const dataHome = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${site.url}/#site`,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: LOCALE_HTML[locale],
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${site.url}/${locale}/heroes?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${site.url}/#editeur`,
      name: site.name,
      url: site.url,
      logo: `${site.url}/icon.svg`,
      sameAs: [site.repository],
    },
  ],
});

/** The tournament strip follows a running tournament (`src/lib/esports-live/`). */
export const revalidate = 300;

const INNER = "page-wrap py-20 sm:py-28 lg:py-32";

/** Every block is a server component from synced data; client parts are small islands. */
export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  // "/nonexistent.txt" lands here as a language: formatting numbers in it threw a 500 before the 404.
  if (!isLocale(locale)) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(dataHome(locale)) }}
      />

      <HomeEsportsStrip locale={locale} />

      {/* Read in the browser, so the page stays static. */}
      <MemberDay />

      <HomeHero locale={locale} />

      <HomeBeginner locale={locale} />

      <SinceLastVisit digest={sinceDigest()} />

      <div className="bg-night-900">
        <div className={INNER}>
          <HomeMeta locale={locale} />
        </div>
      </div>
      <HomePatch locale={locale} />
      <div className="scheme-dark bg-gold-400">
        <div className="page-wrap py-16 sm:py-20 lg:py-24">
          <HomeDaily locale={locale} />
        </div>
      </div>
      <HomeLive locale={locale} />
      <div className={INNER}>
        <HomeJump locale={locale} />
      </div>
      <div className="scheme-dark bg-azure-500">
        <div className={INNER}>
          <HomeCommunity locale={locale} />
        </div>
      </div>
    </>
  );
}
