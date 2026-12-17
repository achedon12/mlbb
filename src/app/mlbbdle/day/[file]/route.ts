import { NextResponse } from "next/server";
import { isLocale, type Locale } from "@/i18n/config";
import { EPOCH } from "@/lib/mlbbdle";
import { mlbbdlePuzzle } from "@/lib/mlbbdle-data";
import { shiftDay, isValidDay, dayUtc } from "@/lib/quiz";

/**
 * One day's MLBBdle puzzle, fetched by the static page for its UTC date. Served up to tomorrow only:
 * a slightly fast clock gets no error, and the days ahead stay secret.
 */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = /^([a-z]{2,3})-(\d{4}-\d{2}-\d{2})\.json$/.exec((await params).file);
  if (!m || !isLocale(m[1]) || !isValidDay(m[2])) return new NextResponse(null, { status: 404 });
  const [, language, day] = m;
  const today = dayUtc(new Date());
  if (day < EPOCH || day > shiftDay(today, 1)) return new NextResponse(null, { status: 404 });

  const puzzle = mlbbdlePuzzle(language as Locale, day);
  if (!puzzle) return new NextResponse(null, { status: 404 });
  const cache = day < today ? "public, max-age=86400" : "public, max-age=600";
  return NextResponse.json(puzzle, { headers: { "Cache-Control": cache } });
}
