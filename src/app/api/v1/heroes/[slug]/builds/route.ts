import { allHeroes, buildsPlayed, heroesBySlug } from "@/lib/data";
import { notFound, responseApi } from "@/lib/api";

/** Per position then rank; an empty object when nothing is measured yet. */
export const dynamic = "force-static";

export function generateStaticParams() {
  return allHeroes.map((h) => ({ slug: h.slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!heroesBySlug.has(slug)) return notFound("Hero");
  return responseApi(buildsPlayed[slug] ?? {});
}
