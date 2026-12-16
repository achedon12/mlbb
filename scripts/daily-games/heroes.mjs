import { readFile } from "node:fs/promises";

/** Values misspelt by the wiki, as `src/i18n/hero-data.ts` corrects them. */
const ALIAS = { phyiscal: "physical" };

/** The same language-independent key as `keyValue` (src/i18n/hero-data.ts); a test compares the two. */
export function keyOf(value) {
  const key = (value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return ALIAS[key] ?? key;
}

function genderOf(raw) {
  const g = (raw ?? "").trim().toLowerCase();
  if (/^(man|male)$/.test(g)) return "male";
  if (/^(wom[ae]n|female)$/.test(g)) return "female";
  return g.startsWith("genderless") ? "none" : "";
}

/**
 * Heroes with the traits the games ask about, as `<field>.<key>` (fields and
 * keys of the MLBBdle roster, which also holds their labels).
 */
export async function loadHeroes() {
  const read = async (f) => JSON.parse(await readFile(`src/data/game/${f}.json`, "utf8"));
  const [heroes, stories] = await Promise.all([read("heroes"), read("stories")]);
  return heroes
    .filter((h) => h.released && h.lanes.length && Number(h.year))
    .map((h) => ({
      slug: h.slug,
      lanes: h.lanes,
      year: Number(h.year),
      traits: [
        ["gender", genderOf(stories[h.slug]?.profile?.gender)],
        ["region", keyOf(h.region)],
        ["resource", keyOf(h.resource)],
        ["damage", keyOf(h.damageType)],
        ["range", keyOf(h.attackType)],
        ...h.roles.map((r) => ["roles", r]),
      ]
        .filter(([, key]) => key)
        .map(([field, key]) => `${field}.${key}`),
    }));
}

export const fieldOf = (trait) => trait.slice(0, trait.indexOf("."));
export const weekday = (day) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
