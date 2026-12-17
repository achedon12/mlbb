/**
 * Environment of the admin panels' browser tests: throwaway values, made up
 * for the test server alone. The site checks them exactly as in production;
 * the tests sign their own session with this secret, nothing is bypassed.
 */
export const PORT = 3201;
export const BOT_PORT = 3202;
export const MATOMO_PORT = 3203;
export const ADMIN_ID = "555555555555555555";
export const PLAYER_ID = "222222222222222222";
export const SESSION_SECRET = "e2e-session-secret-".padEnd(64, "s");
export const MATOMO_TOKEN = "e2e-matomo-token-never-in-a-page";
/** Server of the seed whose page is opened. */
export const GUILD_ID = "100000000000000001";

/** Two folders of the run, under the ignored `test-results`. */
export const DATA_DIR = `${process.cwd()}/test-results/admin-data`;

export const serverEnv = {
  PORT: String(PORT),
  DATABASE_URL: process.env.ADMIN_DATABASE_URL ?? "",
  // The live esports refresh would read Liquipedia and write announcements
  // while the seed empties those tables (a deadlock): off in tests.
  ESPORTS_LIVE: "off",
  BOT_API_SECRET: "e2e-api-secret-".padEnd(64, "a"),
  BOT_SESSION_SECRET: SESSION_SECRET,
  BOT_INTERNAL_URL: `http://127.0.0.1:${BOT_PORT}`,
  DISCORD_CLIENT_ID: "123456789012345678",
  NEXT_PUBLIC_DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "e2e-client-secret-".padEnd(32, "c"),
  BOT_SUPER_ADMIN_IDS: ADMIN_ID,
  NEXT_PUBLIC_MATOMO_URL: `http://127.0.0.1:${MATOMO_PORT}/`,
  NEXT_PUBLIC_MATOMO_SITE_ID: "13",
  MATOMO_API_SITE_ID: "16",
  MATOMO_API_TOKEN: MATOMO_TOKEN,
  DATA_DIR,
  BACKUP_DIR: `${DATA_DIR}/backups`,
  LOGS_DIR: `${DATA_DIR}/logs`,
  // A test run never reads Liquipedia.
  ESPORTS_LIVE: "off",
};
