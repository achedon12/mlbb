import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { asJpeg } from "@/lib/og/assets";
import { eventMonthCard } from "@/lib/og/cards";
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

export default async function Image({ params }: { params: Promise<{ locale: string; month: string }> }) {
  const { locale, month } = await params;
  if (!isLocale(locale)) notFound();
  const image = await eventMonthCard(locale, month);
  if (!image) notFound();
  return asJpeg(image);
}
