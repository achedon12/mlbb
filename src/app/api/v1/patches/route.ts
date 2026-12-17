import { patches } from "@/lib/data";
import { responseApi } from "@/lib/api";

export const dynamic = "force-static";

export function GET() {
  return responseApi(patches, { total: patches.length, liquipedia: true });
}
