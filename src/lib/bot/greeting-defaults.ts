import type { GreetingKind } from "./kinds";

/** Word for word from `bot/src/i18n/en.json` (`ui.greetings`); a unit test fails when they drift. */
export const GREETING_DEFAULTS: Record<GreetingKind, string> = {
  welcome: "Welcome to **{server}**, {user}! There are {count} of us now: pick your roles in Channels & Roles.",
  goodbye: "**{username}** has left the server.",
};
