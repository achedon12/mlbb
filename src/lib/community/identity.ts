import { createHash } from "node:crypto";
import { isBanned } from "./constants";
import { screenText } from "./filter";

/** Game and Discord logins both resolve to one opaque `accountId` that all community data is keyed on. */

const DAY_MS = 24 * 3600 * 1000;

export const DISCORD_EPOCH_MS = 1_420_070_400_000;
/** Throwaway accounts made for a raid wait a week. */
export const DISCORD_MIN_AGE_MS = 7 * DAY_MS;

export function discordCreatedAt(id: string): number | null {
  if (!/^\d{17,20}$/.test(id)) return null;
  const value = BigInt(id);
  if (value >= BigInt("18446744073709551616")) return null; // 2^64
  return Number(value >> BigInt(22)) + DISCORD_EPOCH_MS;
}

/** An unreadable id or a date in the future is not old enough. */
export function discordOldEnough(id: string, now: number): boolean {
  const created = discordCreatedAt(id);
  return created !== null && created <= now && now - created >= DISCORD_MIN_AGE_MS;
}

/** A hash, never the id itself, in a namespace of its own (no game account can share it). */
export const discordAccountId = (discordId: string) =>
  createHash("sha256").update(`mlbb-community-discord:${discordId}`).digest("hex").slice(0, 24);

export const NAME_MAX = 40;

/**
 * Strips control, bidi and zero-width characters and zalgo; a refused or empty name becomes "Member" + a few
 * hash characters, never the Discord id.
 */
export function discordDisplayName(raw: string, accountId: string): string {
  const cleaned = [
    ...raw
      .normalize("NFC")
      .replace(BLANK_FILLERS, " ")
      .replace(/\s+/gu, " ")
      .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "")
      // Stacked combining marks ("zalgo") spill over the lines around: two at most per character.
      .replace(/(\p{M}{2})\p{M}+/gu, "$1")
      .trim(),
  ]
    .slice(0, NAME_MAX)
    .join("")
    .trim();
  const visible = /[\p{L}\p{N}]/u.test(cleaned);
  if (!visible || screenText(cleaned, { newAccount: true }) !== "ok") return `Member ${accountId.slice(0, 6)}`;
  return cleaned;
}

/** Characters that draw nothing yet count as letters to Unicode ("invisible" names): treated as spaces. */
const BLANK_FILLERS = /[\u115F\u1160\u17B4\u17B5\u180E\u2800\u3164\uFFA0\u034F]/gu;

export type GameLogin = { status: "ok"; id: string; name: string } | { status: "none" } | { status: "unavailable" };
export type DiscordLogin = { id: string; name: string } | null;

export type DiscordLink = {
  linkedTo: string | null;
  primaryName: string | null;
  bannedAt: Date | null;
  banUntil: Date | null;
} | null;

export type Member =
  | {
      status: "ok";
      author: { id: string; name: string; provider: "game" | "discord" };
      /** A linked Discord account acts as its game account. */
      via: "game" | "discord";
      linkable: boolean;
      unlinkable: boolean;
    }
  | { status: "discordTooNew" }
  /** Refused even when linked. */
  | { status: "banned" }
  | { status: "none" }
  | { status: "unavailable" };

/**
 * A game login wins; then a banned Discord row is refused; then a linked Discord login acts as its
 * game account; then an unlinked Discord account must be a week old.
 */
export function resolveMember(o: { game: GameLogin; discord: DiscordLogin; link: DiscordLink; now: number }): Member {
  const { game, discord, link, now } = o;
  if (game.status === "ok") {
    return {
      status: "ok",
      author: { id: game.id, name: game.name, provider: "game" },
      via: "game",
      // A banned Discord row is never offered to merge (linking refuses it too).
      linkable: Boolean(discord) && !link?.linkedTo && !isBanned(link, now),
      unlinkable: Boolean(discord) && link?.linkedTo === game.id,
    };
  }
  if (discord) {
    if (isBanned(link, now)) return { status: "banned" };
    if (link?.linkedTo) {
      return { status: "ok", author: { id: link.linkedTo, name: link.primaryName ?? "?", provider: "game" }, via: "discord", linkable: false, unlinkable: false };
    }
    if (!discordOldEnough(discord.id, now)) return { status: "discordTooNew" };
    const id = discordAccountId(discord.id);
    return { status: "ok", author: { id, name: discordDisplayName(discord.name, id), provider: "discord" }, via: "discord", linkable: false, unlinkable: false };
  }
  return game;
}

/** One report per account and target, none on one's own post, which would count towards hiding it. */
export function planReportMerge(o: {
  reports: { id: number; kind: string; targetId: number; reporterId: string; authorId: string }[];
  gameId: string;
  discordId: string;
}): number[] {
  const self = new Set([o.gameId, o.discordId]);
  const byGame = new Set(o.reports.filter((r) => r.reporterId === o.gameId).map((r) => `${r.kind}:${r.targetId}`));
  return o.reports
    .filter((r) => self.has(r.reporterId))
    .filter((r) => self.has(r.authorId) || (r.reporterId === o.discordId && byGame.has(`${r.kind}:${r.targetId}`)))
    .map((r) => r.id);
}

/** A Discord row linked to a game account acts as it: a ban or card hide lands on the game account. */
export function actingAccount(row: { accountId: string; linkedTo: string | null } | null, accountId: string): string {
  return row?.linkedTo ?? accountId;
}

export type VoteRef = { kind: string; targetId: number };

/** One vote per account and target, never on one's own post; each dropped vote takes a point off its target. */
export function planVoteMerge(o: {
  gameVotes: VoteRef[];
  discordVotes: VoteRef[];
  authors: Map<string, string>;
  gameId: string;
  discordId: string;
}): { move: VoteRef[]; drop: { vote: VoteRef; voter: "game" | "discord" }[] } {
  const key = (v: VoteRef) => `${v.kind}:${v.targetId}`;
  const byGame = new Set(o.gameVotes.map(key));
  const move: VoteRef[] = [];
  const drop: { vote: VoteRef; voter: "game" | "discord" }[] = [];
  for (const v of o.discordVotes) {
    if (byGame.has(key(v)) || o.authors.get(key(v)) === o.gameId) drop.push({ vote: v, voter: "discord" });
    else move.push(v);
  }
  for (const v of o.gameVotes) if (o.authors.get(key(v)) === o.discordId) drop.push({ vote: v, voter: "game" });
  return { move, drop };
}
