import { NextResponse } from "next/server";
import { isLocale, LOCALES } from "@/i18n/config";
import { poolQuiz } from "@/lib/quiz-data";

/** Practice pool, fetched on switching to practice; the dotted path skips the language prefix. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ file: `${locale}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const locale = (await params).file.replace(/\.json$/, "");
  if (!isLocale(locale)) return new NextResponse(null, { status: 404 });
  return NextResponse.json(poolQuiz(locale), { headers: { "Cache-Control": "public, max-age=3600" } });
}
