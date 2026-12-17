import { NextResponse } from "next/server";
import { measuresRank } from "@/lib/composition-data";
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
  return NextResponse.json(measuresRank(rank), { headers: { "Cache-Control": "public, max-age=3600" } });
}
