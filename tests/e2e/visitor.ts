import { test as base, type TestInfo } from "@playwright/test";

/**
 * Each test gets its own client address: together they would exhaust the API rate limit (read from
 * the last `X-Forwarded-For` entry) and fail one another with 429s no visitor meets.
 */
function addressOf(testInfo: TestInfo): string {
  const hex = testInfo.testId.replace(/[^0-9a-f]/gi, "").padEnd(6, "0");
  const byte = (i: number) => parseInt(hex.slice(i * 2, i * 2 + 2), 16) % 256;
  return `10.${byte(0)}.${byte(1)}.${byte(2)}`;
}

export const test = base.extend({
  // `provide` is Playwright's `use`, renamed: the React hooks rule reads that name as a hook.
  extraHTTPHeaders: async ({ extraHTTPHeaders }, provide, testInfo) => {
    await provide({ ...extraHTTPHeaders, "x-forwarded-for": addressOf(testInfo) });
  },
});

export { expect } from "@playwright/test";
