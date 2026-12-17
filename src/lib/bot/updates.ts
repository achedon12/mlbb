/**
 * What's new in the bot, newest first. Each entry is posted once, by
 * itself, in every server's default channel (see `announcements.ts`): only
 * the newest, within 30 days of its date, and never again for the same
 * version.
 *
 * Adding one: bump `version` in bot/package.json (a test keeps the two
 * equal) and write one to six short lines, in English (the bot's only
 * language), about what people can now do. A release without anything
 * new for them needs no entry.
 */
export interface BotUpdate {
  /** The bot's version, from bot/package.json. */
  version: string;
  /** YYYY-MM-DD. */
  date: string;
  /** The page the message opens, without the language. */
  url: string;
  /** Keyed `en`: the payload's shape from when the bot spoke several languages, which stored posts still have. */
  items: { en: string[] };
}

export const BOT_UPDATE_NOTES: BotUpdate[] = [
  {
    version: "1.1.0",
    date: "2026-12-16",
    url: "/games",
    items: {
      en: [
        "**Pick & Ban**: a new daily grid, nine heroes to find, five bans",
        "**Draft Spy**: find the enemy team from the clues",
        "**Exact Gold**: three items that cost exactly the day's gold",
        "The bot can post each game every day, in the channel you choose",
      ],
    },
  },
];
