import { NextResponse, type NextRequest } from "next/server";
import { kitImage } from "@/lib/og/social-kit";
import { isKitCanonical, kitFileName, kitPath, parseKitRequest } from "@/lib/social-kit";
import { kitCatalog } from "@/lib/social-kit-catalog";
import { site } from "@/lib/site";

/**
 * Social kit visuals. Same rules as `/api/share/<kind>`: the query is checked against the catalog, no
 * free text is read, and other spellings redirect to the canonical address so each is cached once.
 */
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";
const UNKNOWN = { status: 404, headers: { "Cache-Control": "public, max-age=3600" } };

export async function GET(request: NextRequest, { params }: { params: Promise<{ template: string }> }) {
  const { template } = await params;
  const search = request.nextUrl.search;
  const parsed = parseKitRequest(template, search, kitCatalog);
  if (!parsed) return new NextResponse("Unknown kit visual.", UNKNOWN);
  if (!isKitCanonical(search, parsed)) {
    return NextResponse.redirect(new URL(kitPath(parsed), process.env.NODE_ENV === "production" ? site.url : request.url), {
      status: 308,
      headers: { "Cache-Control": CACHE },
    });
  }
  const image = await kitImage(parsed);
  if (!image) return new NextResponse("Unknown kit visual.", UNKNOWN);
  const body = await image.arrayBuffer();
  return new NextResponse(body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": CACHE,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${kitFileName(parsed)}"`,
    },
  });
}
