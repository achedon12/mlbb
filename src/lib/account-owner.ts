import { isBanned } from "./community/constants";
import { discordAccountId, discordDisplayName, type DiscordLink, type GameLogin } from "./community/identity";

/**
 * The account the request proves, never an id it sends. Any Discord account age is fine: nothing here is public
 * unless turned on.
 */
export type DiscordLoginWithAvatar = { id: string; name: string; avatar: string | null } | null;

export type Owner =
  | { status: "ok"; id: string; name: string; via: "game" | "discord"; discord: DiscordLoginWithAvatar }
  | { status: "none" }
  | { status: "banned" }
  | { status: "unavailable" };

export function resolveOwner(o: { game: GameLogin; discord: DiscordLoginWithAvatar; link: DiscordLink; now: number }): Owner {
  const { game, discord, link, now } = o;
  if (game.status === "ok") return { status: "ok", id: game.id, name: game.name, via: "game", discord };
  if (!discord) return game;
  if (isBanned(link, now)) return { status: "banned" };
  const ownId = discordAccountId(discord.id);
  const name = discordDisplayName(discord.name, ownId);
  if (link?.linkedTo) return { status: "ok", id: link.linkedTo, name: link.primaryName ?? name, via: "discord", discord };
  return { status: "ok", id: ownId, name, via: "discord", discord };
}
