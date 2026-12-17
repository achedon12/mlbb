import names from "@/data/game/names.json";

/** Only `{ slug: name }`: client components must not ship the whole catalogue. */
export const heroesBySlug = names as Record<string, string>;
