import { notFound, permanentRedirect } from "next/navigation";
import { isLocale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** Former progress page, kept for old links. Only a known language goes into the address: never `//another-host`. */
export default async function ProgressPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  permanentRedirect(`/${locale}/account#progress`);
}
