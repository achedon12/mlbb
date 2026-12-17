import type { Metadata } from "next";
import { NotFoundPage } from "@/components/not-found-page";
import { notFoundMetadata } from "@/i18n/seo";

type Params = { params: Promise<{ locale: string }> };

/** Static route with no prebuilt params: each address renders on demand, which turns the 404 signal into the status. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return notFoundMetadata((await params).locale);
}

export function generateStaticParams() {
  return [];
}

export default function UnknownAddress() {
  return <NotFoundPage />;
}
