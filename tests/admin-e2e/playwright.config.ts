import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { BOT_PORT, MATOMO_PORT, MATOMO_TOKEN, PORT, serverEnv } from "./env";

/**
 * Admin panel browser tests: they need a throwaway Postgres and the bot's variables, so they run
 * separately, in CI only. Kept under `tests/` because the image build type-checks everything it holds.
 */
const ROOT = resolve(__dirname, "../..");

export default defineConfig({
  testDir: ".",
  outputDir: `${ROOT}/test-results/admin`,
  globalSetup: "./seed.ts",
  fullyParallel: true,
  forbidOnly: true,
  retries: 1,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      cwd: ROOT,
      command: "node tests/admin-e2e/mocks.mjs",
      url: `http://127.0.0.1:${BOT_PORT}/health`,
      env: { BOT_PORT: String(BOT_PORT), MATOMO_PORT: String(MATOMO_PORT), MATOMO_TOKEN },
      reuseExistingServer: false,
    },
    {
      cwd: ROOT,
      command: "npm run start",
      url: `http://localhost:${PORT}`,
      env: serverEnv,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
