/**
 * Announcement types and daily games: plain constants, in their own module
 * so the dashboard's client component gets them without zod.
 */
/**
 * The languages the bot speaks (`bot/src/i18n/locales.ts`), fewer than the
 * site's: a server's language is picked among these only. A server set to a
 * site language the bot lacks would see the dashboard promise replies the
 * bot cannot write.
 */
export const BOT_LOCALES = ["en", "fr", "it", "es", "id"] as const;
export type BotLocale = (typeof BOT_LOCALES)[number];

export const ANNOUNCEMENT_TYPES = ["patches", "skins", "events", "advanceServer", "esports"] as const;
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

/**
 * What's new in the bot itself (`updates.ts`): not an announcement type of
 * the dashboard's list. It needs no channel: it goes to the server's
 * default channel unless the owner picked another or turned it off.
 */
export const BOT_UPDATES = "botUpdates";
export type PostType = AnnouncementType | typeof BOT_UPDATES;

export const DAILY_GAMES = ["mlbbdle-classic", "mlbbdle-skill", "quiz"] as const;
export type DailyGame = (typeof DAILY_GAMES)[number];

/**
 * Messages posted when a member joins or leaves a server. Placeholders in
 * the owner's text, replaced by the bot when it posts (`bot/src/embeds/greetings.ts`).
 */
export const GREETING_KINDS = ["welcome", "goodbye"] as const;
export type GreetingKind = (typeof GREETING_KINDS)[number];
export const GREETING_PLACEHOLDERS = ["{user}", "{username}", "{server}", "{count}"] as const;
/** Same cap as the column (`VarChar(500)`) and the bot's own clip. */
export const GREETING_MAX_LENGTH = 500;

/**
 * Roles the bot gives a member who joins, in one call: one list for
 * people, another for bots. At most this many each; none chosen, off.
 */
export const MAX_AUTO_ROLES = 3;
export const AUTO_ROLE_TARGETS = ["humans", "bots"] as const;
export type AutoRoleTarget = (typeof AUTO_ROLE_TARGETS)[number];
/**
 * Why the bot will not give a role (`bot/src/discord/auto-roles.ts`):
 * managed by an integration or the boosts, at or above the bot's highest
 * role, or carrying a moderation or administration permission.
 */
export const AUTO_ROLE_REFUSALS = ["managed", "above_bot", "dangerous"] as const;
export type AutoRoleRefusal = (typeof AUTO_ROLE_REFUSALS)[number];

/**
 * Why auto-roles stopped: `bot`, the bot may not give them (Manage Roles
 * lost, a role moved or made dangerous); `granter`, the manager who chose
 * them left or can no longer give them.
 */
export const AUTO_ROLE_FAILURES = ["bot", "granter"] as const;
export type AutoRoleFailure = (typeof AUTO_ROLE_FAILURES)[number];
/** Why a manager may not have the bot give a role (`bot/src/discord/auto-roles.ts`). */
export const GRANTER_REFUSALS = ["not_member", "no_manage_roles", "above_user"] as const;
export type GranterRefusal = (typeof GRANTER_REFUSALS)[number];
/** The save's answer when the manager could not give a chosen role; the dashboard says so. */
export const AUTO_ROLES_NOT_GRANTABLE = "auto-roles not grantable";

/**
 * Self-assign role menus (`bot/src/discord/role-menus.ts`): a message with
 * a select menu of roles the members pick themselves. "single": picking
 * one removes the menu's others (ranks); "multiple": each pick toggles.
 */
export const ROLE_MENU_MODES = ["single", "multiple"] as const;
export type RoleMenuMode = (typeof ROLE_MENU_MODES)[number];
/** Menus per server. */
export const MAX_ROLE_MENUS = 10;
/** Discord's cap on the options of one select menu. */
export const MAX_ROLE_MENU_OPTIONS = 25;
/** Same caps as the columns (`VarChar`), and below Discord's (title 256, option label 100). */
export const ROLE_MENU_TITLE_MAX = 100;
export const ROLE_MENU_DESCRIPTION_MAX = 1000;
export const ROLE_MENU_LABEL_MAX = 80;
/** The save's answer when the manager could not give one of the menu's roles. */
export const ROLE_MENU_NOT_GRANTABLE = "role menu not grantable";
/** The publish's answer when a role of the menu can no longer be given by the bot. */
export const ROLE_MENU_ROLES_UNAVAILABLE = "role menu roles unavailable";

/**
 * Where a menu's message stands: never posted, posted but saved since
 * (the publish sets both dates to the same instant), or up to date.
 */
export type RoleMenuStatus = "draft" | "changed" | "published";

export const roleMenuStatus = (menu: { messageId: string | null; publishedAt: string | null; updatedAt: string }): RoleMenuStatus =>
  !menu.messageId || !menu.publishedAt ? "draft" : new Date(menu.updatedAt) > new Date(menu.publishedAt) ? "changed" : "published";

/**
 * Temporary voice channels (`bot/src/managers/temp-voice.ts`): a member
 * who joins a hub gets a voice channel of their own, deleted once empty.
 * Hubs per server; the name template's cap (the column's `VarChar(80)`,
 * under Discord's 100 once `{user}` is replaced); Discord's user limit (0: none).
 */
export const MAX_TEMP_VOICE_HUBS = 5;
export const TEMP_VOICE_NAME_MAX = 80;
export const TEMP_VOICE_MAX_USER_LIMIT = 99;
export const TEMP_VOICE_PLACEHOLDER = "{user}";
/** The bot's default name, per bot language, for the dashboard's preview (`bot/src/i18n/*.json`, `ui.tempVoice.defaultName`). */
export const TEMP_VOICE_DEFAULT_NAMES: Record<BotLocale, string> = {
  en: "🎯 {user}'s lobby",
  fr: "🎯 Salon de {user}",
  it: "🎯 Lobby di {user}",
  es: "🎯 Sala de {user}",
  id: "🎯 Lobi {user}",
};

/**
 * The name the bot gives a hub's channel, for the dashboard's preview:
 * the template (blank: the default one), `{user}` replaced, clipped to
 * Discord's 100 characters, like `channelName` in `bot/src/managers/temp-voice.ts`.
 */
export function tempVoicePreview(template: string | null, fallback: string, user: string): string {
  const render = (text: string) => text.replaceAll(TEMP_VOICE_PLACEHOLDER, user).replace(/\s+/g, " ").trim();
  const name = (template && render(template)) || render(fallback) || user;
  return [...name].slice(0, 100).join("").trim();
}

/** One channel per daily game; null is off. */
export const DAILY_CHANNEL_FIELDS = ["dailyMlbbdleChannelId", "dailyQuizChannelId", "dailyPickBanChannelId", "dailyDraftSpyChannelId", "dailyExactGoldChannelId"] as const;
