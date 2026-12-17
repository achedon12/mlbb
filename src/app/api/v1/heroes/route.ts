import { skills, allHeroes } from "@/lib/data";
import { responseApi } from "@/lib/api";
import { laneFromParam } from "@/lib/draft";
import type { Lane, Role } from "@/lib/types";

/** No skills or skins in the list: several megabytes would be unusable to a caller that only lists. */
// Reads query parameters: a static response would ignore the filter.
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const settings = new URL(request.url).searchParams;
  const role = settings.get("role") as Role | null;
  const laneParam = settings.get("lane");
  const lane = laneParam === null ? null : (laneFromParam(laneParam) ?? (laneParam as Lane));

  const results = allHeroes
    .filter((h) => (role ? h.roles.includes(role) : true))
    .filter((h) => (lane ? h.lanes.includes(lane) : true))
    .map((h) => ({
      slug: h.slug,
      name: h.name,
      title: h.title,
      roles: h.roles,
      lanes: h.lanes,
      specialties: h.specialties,
      release: h.release,
      ratings: h.ratings,
      skins: h.skins.length,
      skills: (skills("en")[h.slug] ?? []).map((c) => c?.name ?? null),
    }));

  return responseApi(results, { total: results.length });
}
