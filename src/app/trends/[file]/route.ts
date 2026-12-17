import { NextResponse } from "next/server";
import { allHeroes, heroesBySlug } from "@/lib/data";
import { trendsOf } from "@/lib/evolution";
import type { WinStreak } from "@/lib/trends";

/** Per-hero static file, fetched on selection; the dotted path skips the proxy's language prefix and rate limit. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allHeroes.map((h) => ({ file: `${h.slug}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const slug = (await params).file.replace(/\.json$/, "");
  if (!heroesBySlug.has(slug)) return new NextResponse(null, { status: 404 });

  const byRank: Record<string, WinStreak> = {};
  for (const [rank, series] of Object.entries(trendsOf(slug))) {
    if (series) byRank[rank] = { start: series.start, winRate: series.winRate };
  }
  return NextResponse.json(byRank, { headers: { "Cache-Control": "public, max-age=3600" } });
}
