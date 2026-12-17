import { NextResponse } from "next/server";
import { measuredCores, simCatalog } from "@/lib/build-catalog";

/** One file per hero: the whole roster would be 600 KB. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...simCatalog.heroes.keys()].map((hero) => ({ hero }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ hero: string }> }) {
  const { hero } = await params;
  if (!simCatalog.heroes.has(hero)) return new NextResponse(null, { status: 404 });
  return NextResponse.json({ cores: measuredCores(hero) });
}
