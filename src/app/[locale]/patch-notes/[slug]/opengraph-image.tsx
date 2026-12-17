import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { asJpeg } from "@/lib/og/assets";
import { articleCard, patchCard } from "@/lib/og/cards";
import { site } from "@/lib/site";

export const size = { width: 1200, height: 630 };
// JPEG: a fraction of the PNG's weight (`asJpeg`).
export const contentType = "image/jpeg";
// The page's metadata gives the translated text (`metaPage`, `card: true`).
export const alt = site.title;

// Rendered on first request, then kept a week (`OG_REVALIDATE`, src/lib/og/layout.ts).
export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const image = await (patchCard(locale, slug) ?? articleCard(locale, "patch-notes", slug));
  if (!image) notFound();
  return asJpeg(image);
}
