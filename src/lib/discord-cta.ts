/** The server has a channel per topic: the invitation names the one the page's visitor cares about. */

export const DISCORD_CONTEXTS = [
  "hero",
  "tier",
  "teammates",
  "patch",
  "daily",
  "esports",
  "nickname",
  "skins",
  "tools",
  "value",
  "default",
] as const;
export type DiscordContext = (typeof DISCORD_CONTEXTS)[number];

export type DiscordPlacement = "Header" | "Menu" | "Footer" | "Inline" | "Band" | "Moment" | "Toast" | "Popup";

const bare = (pathname: string) => pathname.replace(/^\/[a-z]{2,3}(?=\/|$)/, "") || "/";

export function discordContext(pathname: string): DiscordContext {
  const path = bare(pathname);
  if (/^\/tools\/nickname(\/|$)/.test(path)) return "nickname";
  if (/^\/tools\/(account-value|collection)(\/|$)/.test(path)) return "value";
  if (/^\/(draft|compare)(\/|$)/.test(path) || /^\/tools(\/|$)/.test(path)) return "tools";
  if (/^\/skins(\/|$)/.test(path) || /^\/heroes\/[^/]+\/skins(\/|$)/.test(path)) return "skins";
  if (/^\/heroes\/[^/]+/.test(path) || /^\/builds(\/|$)/.test(path)) return "hero";
  if (/^\/(tier-list|meta|statistics)(\/|$)/.test(path)) return "tier";
  if (/^\/community(\/|$)/.test(path)) return "teammates";
  if (/^\/(patch-notes|news|events)(\/|$)/.test(path)) return "patch";
  if (/^\/(mlbbdle|quiz|games|pick-ban|draft-spy|exact-gold)(\/|$)/.test(path)) return "daily";
  if (/^\/esports(\/|$)/.test(path)) return "esports";
  return "default";
}

/** The most visited pages (Matomo, November 2026), minus those already holding an invitation. */
export function bandContext(pathname: string): DiscordContext | null {
  const path = bare(pathname);
  const own =
    /^\/$/.test(path) ||
    /^\/heroes\/[^/]+$/.test(path) ||
    /^\/tier-list(\/|$)/.test(path) ||
    /^\/(mlbbdle|games|pick-ban|draft-spy|exact-gold)(\/|$)/.test(path) ||
    /^\/patch-notes\/[^/]+/.test(path) ||
    /^\/community(\/|$)/.test(path) ||
    /^\/bot(\/|$)/.test(path);
  if (own) return null;
  const strategic =
    /^\/tools\/[^/]+/.test(path) ||
    /^\/(skins|events|quiz|compare|draft|statistics|meta|esports|lore|patch-notes|heroes)(\/|$)/.test(path);
  return strategic ? discordContext(pathname) : null;
}
