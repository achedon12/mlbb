import { liveSignals, renderUrlset, SITEMAPS, sitemapGroups, type SitemapName } from "@/lib/sitemap";

export const dynamic = "force-static";
export const dynamicParams = false;
// Hourly, so a page leaving `noindex` with live data (the builds hub) joins without a deploy.
export const revalidate = 3600;

const FILE = /^(.+)\.xml$/;

export function generateStaticParams(): { name: string }[] {
  return SITEMAPS.map((s) => ({ name: `${s.name}.xml` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const { name } = await params;
  const entries = sitemapGroups(await liveSignals()).get(name.match(FILE)?.[1] as SitemapName);
  if (!entries) return new Response("Not Found", { status: 404 });
  return new Response(renderUrlset(entries), {
    headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
