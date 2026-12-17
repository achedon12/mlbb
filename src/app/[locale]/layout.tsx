import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Barlow_Condensed, Chakra_Petch, Fira_Sans_Extra_Condensed, Inter, Noto_Sans_Thai, Saira, Saira_Extra_Condensed } from "next/font/google";
import { Header } from "@/components/header";
import { Offline } from "@/components/offline";
import { DiscordPopup } from "@/components/discord-popup";
import { DiscordBand } from "@/components/discord-band";
import { Analytics } from "@/components/analytics";
import { Footer } from "@/components/footer";
import { ErrorReporter } from "@/components/error-reporter";
import { ConsentBanner } from "@/components/consent-banner";
import { VisitClock } from "@/components/visit-clock";
import { AccountSync } from "@/components/account-sync";
import { LocaleProvider } from "@/i18n/provider";
import { LOCALES, DEFAULT_LOCALE, LOCALE_HTML, isLocale } from "@/i18n/config";
import { createT, messagesClient } from "@/i18n/translations";
import { metaLocales, OG_LOCALE, shareImage } from "@/i18n/seo";
import { site } from "@/lib/site";
import { allHeroes } from "@/lib/data";
import { PRERENDERED_LOCALES } from "@/lib/prerender";
import { THEME_SCRIPT } from "@/lib/theme";

/**
 * Self-hosted by `next/font`. Barlow is not preloaded: `next/font` preloads a whole family or none,
 * and its metric-adjusted fallback swaps in place.
 */
const heading = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--heading-font",
  display: "swap",
  preload: false,
});
// No italic of its own: the browser slants it for `display-caps`.
const display = Saira_Extra_Condensed({
  subsets: ["latin"],
  weight: ["800", "900"],
  variable: "--display-font",
  display: "swap",
});

// Figures: tabular digits in Saira's real italic. No generated fallback: an Arial
// "Saira Fallback" would show at full width, then narrow when Saira lands (layout shift).
const figure = Saira({
  subsets: ["latin"],
  style: "italic",
  weight: "variable",
  axes: ["wdth"],
  variable: "--figure-font",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
});

// `display: optional`: body text is never repainted when the font arrives late.
const inter = Inter({
  subsets: ["latin"],
  variable: "--body-font",
  display: "optional",
});

/* Cyrillic and Thai faces (`:lang()` in globals.css): never preloaded, fetched only for the characters they cover. */
const headingCyrillic = Fira_Sans_Extra_Condensed({
  subsets: ["cyrillic"],
  weight: ["600", "700"],
  variable: "--heading-font-cyrillic",
  display: "swap",
  preload: false,
});
const displayCyrillic = Fira_Sans_Extra_Condensed({
  subsets: ["cyrillic"],
  weight: ["800", "900"],
  style: "italic",
  variable: "--display-font-cyrillic",
  display: "swap",
  preload: false,
});
const headingThai = Chakra_Petch({
  subsets: ["thai"],
  weight: ["600", "700"],
  variable: "--heading-font-thai",
  display: "swap",
  preload: false,
});
const displayThai = Chakra_Petch({
  subsets: ["thai"],
  weight: "700",
  style: "italic",
  variable: "--display-font-thai",
  display: "swap",
  preload: false,
});
const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai"],
  variable: "--body-font-thai",
  display: "swap",
  preload: false,
});

const FONTS = [heading, display, figure, inter, headingCyrillic, displayCyrillic, headingThai, displayThai, notoSansThai]
  .map((f) => f.variable)
  .join(" ");

type Params = { params: Promise<{ locale: string }> };

/** The other languages render on first request (`PRERENDERED_LOCALES`, src/lib/prerender.ts). */
export function generateStaticParams() {
  return PRERENDERED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = createT(locale);
  const title = `${site.name} — ${t("common.subtitle")}`;
  const description = t("common.homeDescription", { heroes: allHeroes.length });

  return {
    title: { default: title, template: `%s — ${site.name}` },
    description,
    alternates: {
      ...metaLocales(locale, ""),
      types: { "application/rss+xml": [{ url: "/feed.xml", title: `${site.name}` }] },
    },
    openGraph: {
      type: "website",
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: `${site.url}/${locale}`,
      siteName: site.name,
      title,
      description,
      images: [shareImage(locale)],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: shareImage(locale).url, alt: shareImage(locale).alt }],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = createT(locale);

  return (
    // `data-theme` is written by THEME_SCRIPT before hydration.
    <html lang={LOCALE_HTML[locale] ?? LOCALE_HTML[DEFAULT_LOCALE]} className={FONTS} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        {/* First in the body: a forced theme applies without a flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <LocaleProvider locale={locale} messages={messagesClient(locale)}>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-gold-500 focus:px-4 focus:py-2 focus:font-semibold focus:text-night-950"
          >
            {t("common.skipToContent")}
          </a>
          <ConsentBanner />
          <Header locale={locale} />
          <main id="content" className="flex-1">
            {children}
          </main>
          <DiscordBand />
          <Footer locale={locale} year={new Date().getFullYear()} />
          <Analytics />
          <ErrorReporter />
          <Offline />
          <VisitClock />
          <AccountSync />
          <DiscordPopup />
        </LocaleProvider>
      </body>
    </html>
  );
}
