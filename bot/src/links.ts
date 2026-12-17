import { PermissionFlagsBits } from "discord.js";
import { DEFAULT_SITE_URL } from "./config.js";
import { LANGUAGE } from "./i18n/index.js";

/**
 * Links back to mlbbdex.com.
 *
 * Every page link carries the English prefix (the site serves one URL per
 * language, the bot speaks English) and a campaign tag, so Matomo counts the visits the bot brings
 * as their own source instead of "direct" traffic. `utm_campaign` names the
 * command, to tell which ones send readers to the site.
 */

export function siteLink(siteUrl: string, path: string, campaign?: string): string {
  const url = new URL(`${siteUrl}/${LANGUAGE}${path === "/" ? "" : path}`);
  url.searchParams.set("utm_source", "discord");
  url.searchParams.set("utm_medium", "bot");
  if (campaign) url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}

/**
 * Absolute URL of a site asset ("/visuels/heros/aamon/icone.webp"). Anything
 * that is not a site-relative path or an https URL is dropped: Discord would
 * reject the whole embed for one bad image URL.
 */
export function assetUrl(siteUrl: string, path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https:\/\//.test(path)) return path;
  if (path.startsWith("/") && !path.startsWith("//")) return `${siteUrl}${encodeURI(path)}`;
  return undefined;
}

/**
 * Dex, the site's mascot (`src/components/mascot.tsx`), one pose per moment:
 * `victoire` for a success, `surpris` for an error or an empty answer,
 * `reflexion` for help and explanations, `idee` for a recommendation,
 * `carte` for news and the meta, `salut` for a greeting.
 */
export const DEX_POSES = ["salut", "reflexion", "idee", "surpris", "victoire", "carte"] as const;
export type DexPose = (typeof DEX_POSES)[number];

/** Dex's picture in one pose, served by the site (`public/mascot/`). */
export function dexImage(pose: DexPose, siteUrl: string = DEFAULT_SITE_URL): string {
  return `${siteUrl.replace(/\/+$/, "")}/mascot/dex-${pose}.webp`;
}

/**
 * Invite permissions, least privilege: what the announcements and the replies
 * need, nothing more (no Administrator, no moderation).
 */
export const INVITE_PERMISSIONS =
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.SendMessagesInThreads |
  PermissionFlagsBits.EmbedLinks |
  PermissionFlagsBits.AttachFiles |
  PermissionFlagsBits.ReadMessageHistory |
  PermissionFlagsBits.UseExternalEmojis |
  PermissionFlagsBits.AddReactions;

export function inviteUrl(clientId: string): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("permissions", INVITE_PERMISSIONS.toString());
  url.searchParams.set("scope", "bot applications.commands");
  return url.toString();
}

/**
 * The bot's vote page, on discordbotlist.com where it is live: its top.gg
 * page is a 404 until top.gg approves the listing. The id is kept for that
 * switch back.
 */
export function voteUrl(_clientId: string): string {
  return "https://discordbotlist.com/bots/mlbbdex/upvote";
}
