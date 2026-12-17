/** Plain constants, apart so the dashboard's client component gets them without zod. */
export const ANNOUNCEMENT_TYPES = ["patches", "skins", "events", "advanceServer", "esports"] as const;
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

/** Not one of the dashboard's announcement types: it goes to the default channel unless changed or turned off. */
export const BOT_UPDATES = "botUpdates";
export type PostType = AnnouncementType | typeof BOT_UPDATES;

export const DAILY_GAMES = ["mlbbdle-classic", "mlbbdle-skill", "quiz"] as const;
export type DailyGame = (typeof DAILY_GAMES)[number];

export const GREETING_KINDS = ["welcome", "goodbye"] as const;
export type GreetingKind = (typeof GREETING_KINDS)[number];
export const GREETING_PLACEHOLDERS = ["{user}", "{username}", "{server}", "{count}"] as const;
/** Same cap as the column (`VarChar(500)`) and the bot's own clip. */
export const GREETING_MAX_LENGTH = 500;

export const MAX_AUTO_ROLES = 3;
export const AUTO_ROLE_TARGETS = ["humans", "bots"] as const;
export type AutoRoleTarget = (typeof AUTO_ROLE_TARGETS)[number];
export const AUTO_ROLE_REFUSALS = ["managed", "above_bot", "dangerous"] as const;
export type AutoRoleRefusal = (typeof AUTO_ROLE_REFUSALS)[number];

/** `bot`: the bot may not give them; `granter`: the manager who chose them left or lost the right. */
export const AUTO_ROLE_FAILURES = ["bot", "granter"] as const;
export type AutoRoleFailure = (typeof AUTO_ROLE_FAILURES)[number];
export const GRANTER_REFUSALS = ["not_member", "no_manage_roles", "above_user"] as const;
export type GranterRefusal = (typeof GRANTER_REFUSALS)[number];
export const AUTO_ROLES_NOT_GRANTABLE = "auto-roles not grantable";

/** "single": picking one removes the menu's others (ranks); "multiple": each pick toggles. */
export const ROLE_MENU_MODES = ["single", "multiple"] as const;
export type RoleMenuMode = (typeof ROLE_MENU_MODES)[number];
export const MAX_ROLE_MENUS = 10;
export const MAX_ROLE_MENU_OPTIONS = 25;
/** Same caps as the columns (`VarChar`), and below Discord's (title 256, option label 100). */
export const ROLE_MENU_TITLE_MAX = 100;
export const ROLE_MENU_DESCRIPTION_MAX = 1000;
export const ROLE_MENU_LABEL_MAX = 80;
export const ROLE_MENU_NOT_GRANTABLE = "role menu not grantable";
export const ROLE_MENU_ROLES_UNAVAILABLE = "role menu roles unavailable";

/** The publish sets both dates to the same instant: "changed" means saved since. */
export type RoleMenuStatus = "draft" | "changed" | "published";

export const roleMenuStatus = (menu: { messageId: string | null; publishedAt: string | null; updatedAt: string }): RoleMenuStatus =>
  !menu.messageId || !menu.publishedAt ? "draft" : new Date(menu.updatedAt) > new Date(menu.publishedAt) ? "changed" : "published";

/** Name template capped by the column (`VarChar(80)`), under Discord's 100 once `{user}` is replaced. */
export const MAX_TEMP_VOICE_HUBS = 5;
export const TEMP_VOICE_NAME_MAX = 80;
export const TEMP_VOICE_MAX_USER_LIMIT = 99;
export const TEMP_VOICE_PLACEHOLDER = "{user}";
/** Must match `ui.tempVoice.defaultName` in `bot/src/i18n/en.json`. */
export const TEMP_VOICE_DEFAULT_NAME = "🎯 {user}'s lobby";

/** Mirrors `channelName` in `bot/src/managers/temp-voice.ts`. */
export function tempVoicePreview(template: string | null, fallback: string, user: string): string {
  const render = (text: string) => text.replaceAll(TEMP_VOICE_PLACEHOLDER, user).replace(/\s+/g, " ").trim();
  const name = (template && render(template)) || render(fallback) || user;
  return [...name].slice(0, 100).join("").trim();
}

export const DAILY_CHANNEL_FIELDS = ["dailyMlbbdleChannelId", "dailyQuizChannelId", "dailyPickBanChannelId", "dailyDraftSpyChannelId", "dailyExactGoldChannelId"] as const;
