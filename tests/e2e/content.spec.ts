import { expect, test, type ConsoleMessage } from "@playwright/test";
import { PAGES, PLACEHOLDER, BROKEN_VALUE } from "../../scripts/smoke-check-rules.mjs";

/** Hydrated content of the smoke check pages marked `browser`; a hydration mismatch shows up as a console error. */

/** English and French for every page; the other languages on the pages that list them. */
const BROWSER_LOCALES = ["en", "fr"];

const targets = PAGES.filter((page) => page.browser && !page.discover).flatMap((page) =>
  page.locales
    .filter((locale) => BROWSER_LOCALES.includes(locale) || page.path === "")
    .map((locale) => ({ path: `/${locale}${page.path}`, allowed: page.allowedPlaceholders ?? [] })),
);

/** Only same-origin load failures are regressions of the site. */
function isThirdPartyResourceFailure(message: ConsoleMessage, origin: string): boolean {
  if (!/^Failed to load resource/i.test(message.text())) return false;
  const url = message.location().url;
  return !!url && !url.startsWith(origin);
}

for (const { path, allowed } of targets) {
  test(`content of ${path}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:3001").origin;
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && !isThirdPartyResourceFailure(message, origin)) {
        errors.push(`console: ${message.text()}`);
      }
    });
    page.on("pageerror", (error) => errors.push(`page error: ${error.message}`));

    const response = await page.goto(path, { waitUntil: "load" });
    expect(response?.status(), "status").toBe(200);
    // Give hydration and the requests fired after it a moment to settle.
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});

    const title = await page.title();
    expect.soft(title.trim(), "title").not.toBe("");
    expect.soft(title, "title").not.toContain("{");

    const text = await page.evaluate(() => document.body.innerText);
    const placeholders = [...new Set(text.match(PLACEHOLDER) ?? [])].filter((p) => !allowed.includes(p));
    expect.soft(placeholders, "placeholders in the visible text").toEqual([]);

    // Once hydrated, a value the server did not compute shows up as "NaN" or
    // "[object Object]": the smoke check reads the server HTML and misses it.
    const broken = [...new Set(text.match(BROKEN_VALUE) ?? [])];
    expect.soft(broken, "broken values in the visible text").toEqual([]);

    expect(errors, "console and page errors during load").toEqual([]);
  });
}
