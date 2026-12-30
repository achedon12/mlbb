import { expect, test, type BrowserContext } from "@playwright/test";
import { sealSession, SESSION_COOKIE } from "../../src/lib/bot/session";
import { ADMIN_ID, GUILD_ID, MATOMO_TOKEN, PLAYER_ID, PORT, SESSION_SECRET } from "./env";

/** Every page of both panels: who gets it, how it is served, how it looks on a phone and on a desktop. */
const SITE_PAGES = { overview: "", audience: "/audience", pages: "/pages", events: "/events", api: "/api", community: "/community", errors: "/errors" };
const BOT_PAGES = { overview: "", servers: "/servers", server: `/servers/${GUILD_ID}`, commands: "/commands", announcements: "/announcements", games: "/games", system: "/system" };
const PAGES = [
  ...Object.entries(SITE_PAGES).map(([name, path]) => ({ name: `site-${name}`, path: `/fr/account/admin${path}`, site: true })),
  ...Object.entries(BOT_PAGES).map(([name, path]) => ({ name: `bot-${name}`, path: `/fr/bot/admin${path}`, site: false })),
];

/** A real session, sealed with the test server's secret: what the Discord login ends with. */
const signIn = (context: BrowserContext, id: string) =>
  context.addCookies([
    { name: SESSION_COOKIE, value: sealSession({ sessionSecret: SESSION_SECRET }, { id, name: "Tester", avatar: null }), url: `http://localhost:${PORT}`, httpOnly: true },
  ]);

for (const { name, path, site } of PAGES) {
  test(`${name}: nothing for a visitor without a login`, async ({ request }) => {
    const response = await request.get(path);
    const html = await response.text();
    // The bot panel keeps its Discord sign-in; the site's does not exist.
    expect(response.status()).toBe(site ? 404 : 200);
    expect(html).not.toContain("data-untracked");
    expect(html).not.toContain("Land of Dawn, the very long");
  });

  test(`${name}: 404 for an ordinary user and for a forged session`, async ({ context, request }) => {
    await signIn(context, PLAYER_ID);
    const response = await context.request.get(path);
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).not.toContain("data-untracked");
    expect(html).not.toContain("Administration");

    const forged = sealSession({ sessionSecret: "x".repeat(64) }, { id: ADMIN_ID, name: "Forged", avatar: null });
    const refused = await request.get(path, { headers: { Cookie: `${SESSION_COOKIE}=${forged}` } });
    expect(refused.status()).toBe(site ? 404 : 200);
    expect(await refused.text()).not.toContain("data-untracked");
  });

  test(`${name}: served to the admin, privately, without the token nor a name`, async ({ context }) => {
    await signIn(context, ADMIN_ID);
    const response = await context.request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toMatch(/no-store|private/);
    const html = await response.text();
    expect(html).toContain("data-untracked");
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(html).not.toContain(MATOMO_TOKEN);
    expect(html).not.toContain("secret-player-name");
    expect(html).not.toContain("secret-member-name");
    // A message key left untranslated.
    expect(html).not.toMatch(/pages\.(admin|botAdmin|adminUI)\.\w/);
  });

  for (const width of [360, 1440]) {
    for (const scheme of ["light", "dark"] as const) {
      test(`screenshot of ${name} at ${width}px, ${scheme} theme`, async ({ context, page }) => {
        await signIn(context, ADMIN_ID);
        await page.setViewportSize({ width, height: width < 640 ? 800 : 900 });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto(path);
        await expect(page.locator("main [role=status] .skeleton")).toHaveCount(0);
        const refuse = page.getByRole("button", { name: /refuser|decline|reject/i }).first();
        if (await refuse.isVisible().catch(() => false)) await refuse.click();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        await page.screenshot({ path: `test-results/visual/admin-${name}-${width}-${scheme}.png`, fullPage: true });
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  }
}

test("an unknown or malformed server id is a 404, even for the admin", async ({ context }) => {
  await signIn(context, ADMIN_ID);
  for (const id of ["100000000000009999", "nope", "1%20OR%201"]) {
    expect((await context.request.get(`/fr/bot/admin/servers/${id}`)).status(), id).toBe(404);
  }
});

test("the account page shows the way in to the admin, and no trace of it to others", async ({ browser }) => {
  const player = await browser.newContext();
  await signIn(player, PLAYER_ID);
  const html = await (await player.request.get("/fr/account")).text();
  expect(html).not.toContain("/account/admin");
  expect(html).not.toContain("/bot/admin");
  expect(html).not.toContain("Administration");
  await player.close();

  const admin = await browser.newContext();
  await signIn(admin, ADMIN_ID);
  const page = await admin.newPage();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/fr/account");
  await expect(page.locator("#account-admin")).toBeVisible();
  await page.screenshot({ path: "test-results/visual/admin-account-entry-360.png", fullPage: true });
  await page.locator('a[href="/fr/account/admin"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Administration du site");
  await admin.close();
});

test("servers are searched, filtered and paged from the address, without a script", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await signIn(context, ADMIN_ID);
  const page = await context.newPage();
  await page.goto("/fr/bot/admin/servers?sort=name");
  await page.getByRole("searchbox").fill("server 12");
  await page.getByRole("button", { name: "Afficher" }).click();
  await expect(page).toHaveURL(/q=server\+12/);
  // Streamed in hidden without a script: read from the document.
  expect(await (await context.request.get(page.url())).text()).toContain("Server 12");
  await context.close();
});

test("sections are reached from the phone's row, the current one in view", async ({ context, page }) => {
  await signIn(context, ADMIN_ID);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/fr/bot/admin/system");
  await expect(page.locator('nav a[aria-current="page"]:visible').first()).toBeInViewport();
  await page.getByRole("link", { name: "Commandes", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Commandes");
});
