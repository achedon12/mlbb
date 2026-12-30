import type { Metadata } from "next";
import type { Article } from "@/lib/types";
import { pageHref } from "@/lib/pager";
import { ogPath } from "@/lib/og/layout";
import { site } from "@/lib/site";
import { LOCALES, DEFAULT_LOCALE, LOCALE_HREFLANG, LOCALE_HTML, isLocale, type Locale } from "./config";
import { createT } from "./translations";

/** Metadata for a page about to call `notFound()`: 404 title, `noindex, follow`, no canonical or `hreflang`. */
export function notFoundMetadata(locale: string): Metadata {
  if (!isLocale(locale)) return {};
  return {
    title: createT(locale)("pages.notFound.title"),
    robots: { index: false, follow: true },
    alternates: { canonical: null, languages: {} },
  };
}

/**
 * Canonical and `hreflang` of a translated page. Language codes without region:
 * MLBB's Spanish and French audiences are mostly outside Spain and France.
 */
export function metaLocales(locale: Locale, path: string) {
  const languages: Record<string, string> = Object.fromEntries(LOCALES.map((l) => [LOCALE_HREFLANG[l], `/${l}${path}`]));
  languages["x-default"] = `/${DEFAULT_LOCALE}${path}`;
  return { canonical: `/${locale}${path}`, languages };
}

export function postData(a: Article, path: string, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.title,
    description: a.summary,
    datePublished: a.date,
    dateModified: a.date,
    inLanguage: LOCALE_HTML[locale],
    keywords: a.keywords.join(", "),
    author: { "@type": "Person", name: a.author, url: `https://github.com/${a.author}` },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    mainEntityOfPage: `${site.url}/${locale}${path}`,
  };
}

/** A guide is an `Article`, not a `BlogPosting`: it is kept up to date rather than dated news. */
export function guideData(
  g: { title: string; summary: string; date: string; updated: string; author: string; keywords: string[] },
  o: { path: string; locale: Locale; minutes?: number; section: string },
) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.summary,
    datePublished: g.date,
    dateModified: g.updated,
    inLanguage: LOCALE_HTML[o.locale],
    articleSection: o.section,
    ...(o.minutes ? { timeRequired: `PT${o.minutes}M` } : {}),
    ...(g.keywords.length ? { keywords: g.keywords.join(", ") } : {}),
    author: { "@type": "Person", name: g.author, url: `https://github.com/${g.author}` },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    about: { "@type": "VideoGame", name: "Mobile Legends: Bang Bang", publisher: "Moonton" },
    mainEntityOfPage: `${site.url}/${o.locale}${o.path}`,
  };
}

export function guidesHubData(
  locale: Locale,
  o: { name: string; description: string; path: string; guides: { title: string; slug: string }[] },
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: o.name,
    description: o.description,
    url: `${site.url}/${locale}${o.path}`,
    inLanguage: LOCALE_HTML[locale],
    isPartOf: { "@type": "WebSite", name: site.name, url: site.url },
    mainEntity: {
      "@type": "ItemList",
      name: o.name,
      numberOfItems: o.guides.length,
      itemListElement: o.guides.map((g, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: g.title,
        url: `${site.url}/${locale}${o.path}/${g.slug}`,
      })),
    },
  };
}

export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  fr: "fr_FR",
  it: "it_IT",
  es: "es_ES",
  id: "id_ID",
  fil: "fil_PH",
  th: "th_TH",
  pt: "pt_BR",
  ru: "ru_RU",
};

export function dataTool(
  locale: Locale,
  o: { name: string; description: string; path: string; category: "GameApplication" | "UtilitiesApplication" },
) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: o.name,
    description: o.description,
    url: `${site.url}/${locale}${o.path}`,
    applicationCategory: o.category,
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: LOCALE_HTML[locale],
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    about: { "@type": "VideoGame", name: "Mobile Legends: Bang Bang", publisher: "Moonton" },
  };
}

export function heroListData(
  locale: Locale,
  o: {
    name: string;
    description: string;
    path: string;
    heroes: { name: string; slug: string }[];
    changed?: string;
    /** True when the order is a ranking, strongest first. */
    ranked?: boolean;
  },
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: o.name,
    description: o.description,
    url: `${site.url}/${locale}${o.path}`,
    inLanguage: LOCALE_HTML[locale],
    ...(o.changed ? { dateModified: o.changed } : {}),
    isPartOf: { "@type": "WebSite", name: site.name, url: site.url },
    mainEntity: {
      "@type": "ItemList",
      name: o.name,
      numberOfItems: o.heroes.length,
      ...(o.ranked ? { itemListOrder: "https://schema.org/ItemListOrderDescending" } : {}),
      itemListElement: o.heroes.map((h, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: h.name,
        url: `${site.url}/${locale}/heroes/${h.slug}`,
      })),
    },
  };
}

export function shareImage(locale: Locale) {
  return { url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: `${site.name} — ${createT(locale)("common.subtitle")}` };
}

/** Past this, "… — MLBBDex" would be cut in results: the title then goes without the brand. */
export const TITLE_MAX = 60;

/**
 * A title past the limit loses its closing "(…)" — the patch in every language —
 * rather than be cut mid-word in results: a longer patch name ("2.2.38a") or rank
 * name must not push it over.
 */
export function fitTitle(title: string): string {
  return title.length > TITLE_MAX ? title.replace(/\s*\([^()]*\)\s*$/, "") : title;
}

export const brandedTitle = (title: string) => `${title} — ${site.name}`;

export const DESCRIPTION_MAX = 155;

/** A page's metadata, always with a share image: a page's own `openGraph` replaces the template's, image included. */
export function metaPage(
  locale: Locale,
  o: {
    title: string;
    description: string;
    path: string;
    share?: string;
    image?: string;
    /** The page has its own `opengraph-image` route (`src/lib/og/cards.tsx`), used when no `image` is given. */
    card?: boolean;
    type?: "website" | "article";
    keywords?: string[];
    published?: string;
    author?: string;
  },
): Metadata {
  const titleShare = brandedTitle(o.title);
  const own = o.image ?? (o.card ? ogPath(locale, o.path) : null);
  const images = [own ? { url: own, alt: titleShare, ...(o.image ? {} : { width: 1200, height: 630 }) } : shareImage(locale)];
  const descriptionShare = o.share ?? o.description;
  const openGraph = {
    type: o.type ?? "website",
    siteName: site.name,
    locale: OG_LOCALE[locale],
    title: titleShare,
    description: descriptionShare,
    url: `/${locale}${o.path}`,
    images,
    ...(o.type === "article" && o.published
      ? { publishedTime: o.published, authors: o.author ? [o.author] : undefined }
      : {}),
  } as Metadata["openGraph"];
  return {
    title: titleShare.length > TITLE_MAX ? { absolute: o.title } : o.title,
    description: o.description,
    ...(o.keywords?.length ? { keywords: o.keywords } : {}),
    alternates: metaLocales(locale, o.path),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: titleShare,
      description: descriptionShare,
      images: images.map((i) => ({ url: i.url, alt: i.alt })),
    },
  };
}

/** `metaPage`'s `card: true` for metadata from a shared builder (the tier list's lanes and roles). */
export function withCard(meta: Metadata, locale: Locale, path: string): Metadata {
  const url = ogPath(locale, path);
  const alt = typeof meta.openGraph?.title === "string" ? meta.openGraph.title : site.name;
  return {
    ...meta,
    openGraph: { ...meta.openGraph, images: [{ url, alt, width: 1200, height: 630 }] },
    twitter: { ...meta.twitter, images: [{ url, alt }] },
  };
}

/**
 * Pages past the first of a paginated list: their own canonical and `noindex, follow`,
 * since every item already has its own address in the sitemap.
 */
export function metaPaged(meta: Metadata, locale: Locale, path: string, page: number): Metadata {
  if (page <= 1) return meta;
  return {
    ...meta,
    alternates: metaLocales(locale, pageHref(path, null, page)),
    robots: { index: false, follow: true },
  };
}
