import type { GreetingKind } from "./kinds";

/**
 * The bot's default welcome and goodbye texts, word for word
 * (`bot/src/i18n/en.json`, `ui.greetings`): the bot speaks English only, so
 * the dashboard shows these whatever the page's language.
 * `tests/unit/bot-greeting-defaults.test.ts` fails as soon as these drift
 * from the bot's file.
 */
export const GREETING_DEFAULTS: Record<GreetingKind, string> = {
  welcome: "Welcome to **{server}**, {user}! There are {count} of us now: pick your roles in Channels & Roles.",
  goodbye: "**{username}** has left the server.",
};
