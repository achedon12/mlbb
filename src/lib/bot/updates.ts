/**
 * Only the newest entry is posted, once, within 30 days. Adding one: bump bot/package.json's version (a test
 * keeps them equal).
 */
export interface BotUpdate {
  version: string;
  date: string;
  /** Without the language. */
  url: string;
  /** Keyed `en`: the shape from when the bot spoke several languages, which stored posts still have. */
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
