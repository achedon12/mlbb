import { expect, test } from "@playwright/test";

/**
 * Full-page screenshots of the main pages at three widths, kept as a CI
 * artifact ("visual-screenshots") so a layout change can be looked at
 * without running the site. Nothing is compared: this only records.
 */
const WIDTHS = [
  { name: "mobile", width: 360, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];
const PAGES = [
  { name: "home", path: "/fr" },
  { name: "home-en", path: "/en" },
  { name: "nickname-en", path: "/en/tools/nickname" },
];

for (const { name: size, width, height } of WIDTHS) {
  for (const { name, path } of PAGES) {
    test(`screenshot of ${name} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      // Without motion: nothing still arriving when the shot is taken.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      // Dismiss the consent banner so it does not hide the bottom of the view.
      const refuse = page.getByRole("button", { name: /refuser|decline|reject/i }).first();
      if (await refuse.isVisible().catch(() => false)) await refuse.click();
      // Let lazy images and count-up figures settle.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `test-results/visual/${name}-${size}.png`, fullPage: true });
      // The elements wider than the screen, to find what scrolls sideways.
      const wide = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const label = (el: Element) => `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "").slice(0, 70)}`;
        const rows = [...document.querySelectorAll("body *")]
          .map((el) => ({ el, right: Math.round(el.getBoundingClientRect().right) }))
          .filter(({ right }) => right > vw + 1)
          // Inside a scrolling or clipping box, a wide child does not widen the page.
          .filter(({ el }) => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(p).overflowX)) return false;
            }
            return true;
          })
          .sort((x, y) => y.right - x.right)
          .slice(0, 12)
          .map(({ el, right }) => {
            const chain: string[] = [];
            for (let p = el.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) chain.push(label(p));
            return `${right} ${label(el)}\n    < ${chain.join("\n    < ")}`;
          });
        // Which block widens the page: hide each one in turn and measure.
        const culprits: string[] = [];
        const probe = (root: Element, depth: number) => {
          for (const child of [...root.children]) {
            const el = child as HTMLElement;
            const before = el.style.display;
            el.style.display = "none";
            const fixed = document.documentElement.scrollWidth <= vw + 1;
            el.style.display = before;
            if (fixed) {
              culprits.push(`${"  ".repeat(depth)}${label(el)}`);
              if (depth < 6) probe(el, depth + 1);
              return;
            }
          }
        };
        if (document.documentElement.scrollWidth > vw + 1) probe(document.body, 0);
        return [`scrollWidth=${document.documentElement.scrollWidth} clientWidth=${vw}`, "culprit path:", ...culprits, "widest:", ...rows];
      });
      const { writeFileSync, mkdirSync } = await import("node:fs");
      mkdirSync("test-results/visual", { recursive: true });
      writeFileSync(`test-results/visual/${name}-${size}-overflow.txt`, wide.join("\n"));
    });
  }
}

/**
 * Both themes (light "paper" and dark): the home at the narrowest and the
 * widest width, hero pages (one well measured, one not yet) on a phone and a
 * desktop, the tier list on a
 * desktop. Named `…-light` / `…-dark`, beside the shots above in the
 * same artifact.
 */
const THEMED = [
  { name: "home", path: "/fr", widths: [360, 1440] },
  { name: "hero-layla", path: "/fr/heroes/layla", widths: [360, 1440] },
  // A hero released too recently to be measured: the page says so, without empty boxes.
  { name: "hero-dori", path: "/fr/heroes/dori", widths: [360, 1440] },
  { name: "tier-list", path: "/fr/tier-list", widths: [1440] },
  { name: "hero-skins", path: "/fr/heroes/layla/skins", widths: [360, 1440] },
  { name: "hero-counters", path: "/fr/heroes/layla/counters", widths: [360, 1440] },
  { name: "nickname", path: "/fr/tools/nickname", widths: [360, 1440] },
  { name: "games", path: "/fr/games", widths: [360, 1440] },
  { name: "pick-ban", path: "/fr/pick-ban", widths: [360, 1440] },
  { name: "draft-spy", path: "/fr/draft-spy", widths: [360, 1440] },
  { name: "exact-gold", path: "/fr/exact-gold", widths: [360, 1440] },
  // Tournaments: finished with a full bracket, a league with playoffs, one not started yet.
  { name: "esports-m7", path: "/fr/esports/m7-world-championship", widths: [360, 1440] },
  { name: "esports-mpl-id", path: "/fr/esports/mpl-id-season-18", widths: [360, 1440] },
  { name: "esports-m8", path: "/fr/esports/m8-world-championship", widths: [360, 1440] },
];

for (const scheme of ["light", "dark"] as const) {
  for (const { name, path, widths } of THEMED) {
    for (const width of widths) {
      test(`screenshot of ${name} at ${width}px, ${scheme} theme`, async ({ page }) => {
        await page.setViewportSize({ width, height: width < 640 ? 800 : 900 });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto(path);
        const refuse = page.getByRole("button", { name: /refuser|decline|reject/i }).first();
        if (await refuse.isVisible().catch(() => false)) await refuse.click();
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 120));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `test-results/visual/${name}-${width}-${scheme}.png`, fullPage: true });
      });
    }
  }
}

/**
 * The live tournament pieces, framed close: the home page's strip (the first
 * screen, while a tournament is played), and a tournament's header and hero
 * statistics, on a phone and a desktop, in both themes.
 */
for (const scheme of ["light", "dark"] as const) {
  for (const width of [360, 1440]) {
    test(`screenshot of the tournament strip and tables at ${width}px, ${scheme} theme`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 640 ? 800 : 900 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto("/fr");
      const refuse = page.getByRole("button", { name: /refuser|decline|reject/i }).first();
      if (await refuse.isVisible().catch(() => false)) await refuse.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `test-results/visual/home-strip-${width}-${scheme}.png` });
      await page.goto("/fr/esports/m8-world-championship");
      await page.waitForTimeout(800);
      await page.screenshot({ path: `test-results/visual/esports-m8-header-${width}-${scheme}.png` });
      await page.goto("/fr/esports/m7-world-championship");
      await page.waitForTimeout(800);
      await page.screenshot({ path: `test-results/visual/esports-m7-header-${width}-${scheme}.png` });
      const heroes = page.locator("#tournament-heroes");
      await heroes.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await heroes.screenshot({ path: `test-results/visual/esports-m7-heroes-${width}-${scheme}.png` });
    });
  }
}

/**
 * The nickname generator once used, on a phone and a desktop, in English (most
 * of its visitors): a long name copied, so the shot shows the length badges,
 * the line and the next steps under the copied row, and the recent list.
 */
test.describe("nickname generator in use", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });
  for (const width of [360, 1440]) {
    test(`screenshot of the nickname generator after a copy at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 640 ? 800 : 900 });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto("/en/tools/nickname");
      const refuse = page.getByRole("button", { name: /refuser|decline|reject/i }).first();
      if (await refuse.isVisible().catch(() => false)) await refuse.click();
      const field = page.getByRole("textbox", { name: /your nickname/i });
      const copy = page.getByRole("button", { name: /^copy the bold style$/i });
      await expect(async () => {
        await field.fill("ShadowFox");
        await copy.click();
        await expect(page.getByRole("navigation", { name: /what next/i }).first()).toBeVisible({ timeout: 1_000 });
      }).toPass();
      await page.reload();
      await field.fill("ShadowFoxTheHunter");
      await copy.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `test-results/visual/nickname-used-${width}.png`, fullPage: true });
    });
  }
});
