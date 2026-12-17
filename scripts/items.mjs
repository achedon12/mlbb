/**
 * Which items are still in the game, and what other sources call them. The wiki's "Removed" shares the
 * `availability` field and is wrong both ways (Floryn's items are marked removed), so Liquipedia's
 * `status=Removed` decides, else the wiki's word only if the official catalogue no longer lists the item.
 * Renaming rules mirror `src/lib/item-names.ts`.
 */
import { readFileSync } from "node:fs";

const NAMES = JSON.parse(readFileSync(new URL("../src/data/item-names.json", import.meta.url), "utf8"));
const RENAMED = new Map(Object.entries(NAMES.renamed).map(([from, to]) => [from.toLowerCase(), to]));
const BLESSING = /^(?:Ice|Flame|Behemoth) Hunter's\s+/i;
const ENCHANT = /\s*-\s*(Favor|Encourage|Conceal|Dire Hit)\s*$/i;

/** The catalogue item behind a name: "Ice Hunter's Magic Boots" → "Magic Shoes". */
export function baseItemName(name) {
  const trimmed = String(name ?? "").trim();
  const whole = RENAMED.get(trimmed.toLowerCase());
  if (whole) return whole;
  const rest = trimmed.replace(BLESSING, "");
  const enchant = ENCHANT.exec(rest);
  const base = (enchant ? rest.slice(0, enchant.index) : rest).trim();
  return RENAMED.get(base.toLowerCase()) ?? base;
}

/** Title of the item's Liquipedia page, which keeps some older names. */
export const liquipediaItemTitle = (name) => NAMES.liquipediaTitles[name] ?? name;

/** `official`: official catalogue names mapped to the site's, or null when the catalogue did not answer. */
export function itemRemoved({ name, availability, liquipedia, official }) {
  if (liquipedia?.status === "removed") return true;
  if (liquipedia?.status === "available") return false;
  if (!/^removed$/i.test(String(availability ?? "").trim())) return false;
  return official ? !official.has(name) : true;
}

/** Official catalogue names, as the site names the items. */
export function officialItemNames(records) {
  return new Set(
    (records ?? [])
      .map((r) => String(r?.data?.equipname ?? ""))
      // "Twilight Armor (Discarded)": kept by the game for old records, not sold.
      .filter((n) => n && !/\(discarded\)/i.test(n))
      .map(baseItemName),
  );
}

/**
 * Neither source is official: the site keeps the wiki's price (edited more recently) and the sync lists
 * the gaps to check in game.
 */
export function priceGaps(items, liquipediaByName) {
  return items.flatMap((o) => {
    const lp = liquipediaByName.get(o.name);
    return lp?.price != null && o.price != null && lp.price !== o.price ? [{ name: o.name, wiki: o.price, liquipedia: lp.price }] : [];
  });
}
