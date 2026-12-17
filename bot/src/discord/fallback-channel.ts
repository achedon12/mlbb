/**
 * Where the bot posts its own news in a server with no usable default
 * (system) channel: a chat channel it may write in, never one that would
 * make it look out of place.
 *
 * Left out: announcement channels, the rules and moderator-update channels
 * Discord knows of, and channels named for rules, news, welcome, logs or
 * staff. Among the rest, a channel named for chat or for bots comes first,
 * then the first one in the server's order. Null when nothing fits: the
 * message is then not posted at all.
 */

export interface PostableChannel {
  id: string;
  name: string;
  type: "text" | "announcement";
}

const AVOIDED =
  /rule|r[eè]gle|regla|regol|aturan|announce|annonce|anuncio|annunci|pengumuman|news|nouveaut|update|welcome|bienvenu|benvenut|selamat|log|mod|admin|staff|verif|info|faq|ticket|report|support|giveaway|partner|boost|role|r[oô]le/i;
const PREFERRED = /general|g[ée]n[ée]ral|chat|discu|lounge|talk|obrolan|ngobrol|bot|mlbb|mobile.?legend/i;

export function fallbackChannel(
  channels: readonly PostableChannel[],
  avoidIds: readonly (string | null | undefined)[] = [],
): string | null {
  const avoid = new Set(avoidIds.filter(Boolean));
  const usable = channels.filter((c) => c.type === "text" && !avoid.has(c.id) && !AVOIDED.test(c.name));
  return (usable.find((c) => PREFERRED.test(c.name)) ?? usable[0])?.id ?? null;
}
