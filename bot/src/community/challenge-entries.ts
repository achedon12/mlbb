/**
 * The weekly challenge's entries and winner, pure: which thread messages
 * count (a member's first image post before the cutoff), how many votes an
 * entry has, and who wins (most votes, ties to the earliest entry).
 */

/** The vote emoji the bot adds under every entry. */
export const VOTE_EMOJI = "🔥";

export interface ThreadAttachment {
  filename?: string;
  content_type?: string;
}

/** A thread message as Discord's REST API gives it, reduced to what counts. */
export interface ThreadMessage {
  id: string;
  timestamp: string;
  author?: { id?: string; bot?: boolean; username?: string; global_name?: string | null };
  attachments?: ThreadAttachment[];
}

export interface Entry {
  discordUserId: string;
  discordUserName: string;
  messageId: string;
  /** ISO time of the post. */
  postedAt: string;
}

const IMAGE_NAME = /\.(png|jpe?g|webp|gif|heic|avif)$/i;

export function isImage(a: ThreadAttachment): boolean {
  if (a.content_type) return a.content_type.toLowerCase().startsWith("image/");
  return IMAGE_NAME.test(a.filename ?? "");
}

/** Snowflakes compare as numbers: the later message has the larger id. */
export function compareIds(a: string, b: string): number {
  return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
}

/**
 * The new entries among thread messages: posts with at least one image, by
 * a member (no bot), before the cutoff, one per member (the first; members
 * who already entered are skipped). Oldest first.
 */
export function newEntries(messages: readonly ThreadMessage[], entered: ReadonlySet<string>, cutoff: number): Entry[] {
  const seen = new Set(entered);
  const out: Entry[] = [];
  for (const m of [...messages].sort((a, b) => compareIds(a.id, b.id))) {
    const id = m.author?.id;
    if (!id || m.author?.bot || seen.has(id)) continue;
    if (Date.parse(m.timestamp) >= cutoff) continue;
    if (!(m.attachments ?? []).some(isImage)) continue;
    seen.add(id);
    out.push({ discordUserId: id, discordUserName: (m.author?.global_name || m.author?.username || id).slice(0, 64), messageId: m.id, postedAt: m.timestamp });
  }
  return out;
}

/** An entry's votes: the members who reacted with the vote emoji, the bot and the author left out. */
export function countVotes(voters: readonly string[], authorId: string, botId: string): number {
  return new Set(voters.filter((id) => id !== authorId && id !== botId)).size;
}

export interface Scored extends Entry {
  votes: number;
}

/** The winner: most votes, the earliest entry on a tie; none without a single vote. */
export function pickWinner(entries: readonly Scored[]): Scored | null {
  let best: Scored | null = null;
  for (const e of entries) {
    if (e.votes <= 0) continue;
    if (!best || e.votes > best.votes || (e.votes === best.votes && compareIds(e.messageId, best.messageId) < 0)) best = e;
  }
  return best;
}

/**
 * Who loses and who gets the role: the previous holder loses it (the role
 * lasts one week), unless they won again.
 */
export function roleChange(previous: string | null, winner: string | null): { add: string[]; remove: string[]; keep: string[] } {
  if (previous && previous === winner) return { add: [], remove: [], keep: [winner] };
  return { add: winner ? [winner] : [], remove: previous ? [previous] : [], keep: [] };
}
