import { NextResponse } from "next/server";
import { LOCALES } from "@/i18n/config";
import { encodeIndex } from "@/lib/skin-catalog";
import { catalogSkins } from "@/lib/skin-catalog-server";

/** Compact skin index, fetched on demand so no page embeds the thousand skins. */
export const dynamic = "force-static";
// The dotted address bypasses the proxy: unknown languages must 404 rather than build on demand.
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export function GET() {
  return NextResponse.json(encodeIndex(catalogSkins()));
}
