import { renderSitemapIndex } from "@/lib/sitemap";

/** Sitemap index submitted to Search Console; children in `src/lib/sitemap.ts`. */
export const dynamic = "force-static";

export function GET(): Response {
  return new Response(renderSitemapIndex(), {
    headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
