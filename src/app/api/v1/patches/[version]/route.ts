import { detailedPatches, patchDetails } from "@/lib/data";
import { notFound, responseApi } from "@/lib/api";
import { isLocale } from "@/i18n/config";

// Reads `?locale=`: a static response would ignore it.
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  if (!patchDetails[version]) return notFound("Patch");
  const requested = new URL(request.url).searchParams.get("locale") ?? "en";
  const locale = isLocale(requested) ? requested : "en";
  const patch = detailedPatches(locale)[version];
  return responseApi(patch, { liquipedia: patch?.source === "liquipedia" || patch?.adjustmentsSource === "liquipedia" });
}
