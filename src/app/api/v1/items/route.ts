import { itemsFor } from "@/lib/data";
import { localeParam, responseApi } from "@/lib/api";

// Reads query parameters: a static response would ignore the filter.
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const settings = new URL(request.url).searchParams;
  const all = itemsFor(localeParam(settings));
  const category = settings.get("category");
  const results = category
    ? all.filter((o) => o.category.toLowerCase() === category.toLowerCase())
    : all;

  return responseApi(results, { total: results.length });
}
