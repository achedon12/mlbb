import { NextResponse } from "next/server";
import { counters, heroesBySlug } from "@/lib/data";
import { measuredGaps, type MatchupsRank } from "@/lib/matchups";
import { RANKS_CLASSES } from "@/lib/tier-list";

/** Per-rank static file, fetched when a rank is chosen; the dotted path skips the language prefix. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return RANKS_CLASSES.map((r) => ({ file: `${r}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const name = (await params).file.replace(/\.json$/, "");
  const rank = RANKS_CLASSES.find((r) => r === name);
  if (!rank) return new NextResponse(null, { status: 404 });
  const body: MatchupsRank = { rank, gaps: measuredGaps(counters, rank, (s) => heroesBySlug.has(s)) };
  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
