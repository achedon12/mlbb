/** Old anchors live on in links shared elsewhere; a key ending in "-" is a prefix ("rang-" → "rank-"). */
export type AnchorAliases = Readonly<Record<string, string>>;

export function resolveAnchor(hash: string, aliases: AnchorAliases): string | null {
  const id = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!id) return null;
  if (Object.hasOwn(aliases, id) && !id.endsWith("-")) return aliases[id];
  for (const [from, to] of Object.entries(aliases)) {
    if (from.endsWith("-") && id.startsWith(from) && id.length > from.length) return to + id.slice(from.length);
  }
  return null;
}
