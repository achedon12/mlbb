import type { Page } from "@playwright/test";
import { expect, test } from "./visitor";

/**
 * A tournament page as a visitor reads it: the stage strip, the standings,
 * the bracket (the whole tree on a desktop, round by round on a phone), the
 * Swiss rounds and the match lists. Only roles, labels and accessible names.
 *
 * M7 is over (its data no longer moves), MPL ID season 18 too; M8 fills in
 * with the daily sync, so only its structure is checked.
 */

const PHONE = { width: 360, height: 800 };
const DESKTOP = { width: 1440, height: 900 };

const section = (page: Page, name: RegExp) => page.getByRole("region", { name }).filter({ has: page.getByRole("heading", { level: 2, name }) });

/** Clicks a tab once hydrated (a click before that changes nothing). */
async function openTab(page: Page, list: ReturnType<Page["getByRole"]>, name: RegExp) {
  await expect(async () => {
    await list.getByRole("tab", { name }).click();
    await expect(list.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true", { timeout: 1_000 });
  }).toPass();
}

async function noSidewaysScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client + 1);
}

test.describe("M7 World Championship, finished", () => {
  test("desktop: stage strip, standings and the whole knockout bracket", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/fr/esports/m7-world-championship");

    const strip = page.getByRole("navigation", { name: /phases du tournoi/i });
    for (const name of [/wildcard/i, /phase suisse/i, /phase à élimination/i, /drafts|héros/i]) {
      await expect(strip.getByRole("link", { name }).first()).toBeVisible();
    }
    await strip.getByRole("link", { name: /phase à élimination/i }).click();
    await expect(page).toHaveURL(/#stage-knockoutStage$/);

    // The Swiss standings: a real table with its headers, zones spelled out.
    const swiss = section(page, /phase suisse/i);
    const table = swiss.getByRole("table");
    for (const name of [/équipe/i, /séries/i, /diff/i]) await expect(table.getByRole("columnheader", { name })).toBeVisible();
    await expect(table.getByRole("row")).toHaveCount(17);
    await expect(table.getByText(/qualifié/i).first()).toBeAttached();

    // The bracket: a list per round, the grand final won by the champion.
    const knockout = section(page, /phase à élimination/i);
    const board = knockout.getByRole("region", { name: /tableau complet/i });
    await expect(board).toBeVisible();
    await expect(board.getByRole("heading", { name: /grande finale/i })).toBeVisible();
    await expect(board.getByRole("heading", { name: /tableau bas/i }).first()).toBeVisible();
    const final = board.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /grande finale/i }) });
    await expect(final.getByText(/aurora gaming ph/i)).toBeVisible();
    await expect(final.getByText(/vainqueur/i).first()).toBeAttached();
    await noSidewaysScroll(page);
  });

  test("phone: the knockout round by round, opening on the grand final", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/fr/esports/m7-world-championship");
    const knockout = section(page, /phase à élimination/i);
    const rounds = knockout.getByRole("tablist", { name: /tours/i });
    await expect(rounds).toBeVisible();
    await expect(rounds.getByRole("tab", { selected: true })).toHaveAccessibleName(/grande finale/i);
    await expect(knockout.getByRole("tabpanel").filter({ visible: true }).getByText(/remporte le tournoi/i)).toBeVisible();

    // The first upper round: each match says where its winner goes.
    await openTab(page, rounds, /tableau haut.*quarts/i);
    const panel = knockout.getByRole("tabpanel").filter({ visible: true });
    await expect(panel.getByText(/vainqueur → tableau haut · demi-finales/i).first()).toBeVisible();
    await expect(panel.getByRole("listitem")).toHaveCount(4);

    // Arrow keys move between rounds.
    await rounds.getByRole("tab", { selected: true }).press("ArrowRight");
    await expect(rounds.getByRole("tab", { selected: true })).toHaveAccessibleName(/demi-finales/i);
    await noSidewaysScroll(page);
  });
});

test.describe("MPL ID season 18", () => {
  test("regular season: standings recomputed from the weeks, the last week open", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/fr/esports/mpl-id-season-18");
    const season = section(page, /saison régulière/i);
    const table = season.getByRole("table");
    await expect(table.getByRole("columnheader", { name: /séries/i })).toBeVisible();
    await expect(table.getByRole("rowheader", { name: /bigetron/i })).toBeVisible();

    const weeks = season.getByRole("tablist", { name: /matchs/i });
    await expect(weeks.getByRole("tab", { selected: true })).toHaveAccessibleName(/semaine 9/i);
    await openTab(page, weeks, /semaine 1$/i);
    await expect(season.getByRole("tabpanel").filter({ visible: true }).getByText(/evos/i).first()).toBeVisible();
    await noSidewaysScroll(page);
  });

  test("playoffs: the bracket ends with the grand final", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/fr/esports/mpl-id-season-18");
    const board = section(page, /playoffs/i).getByRole("region", { name: /tableau complet/i });
    await expect(board.getByRole("heading", { name: /grande finale/i })).toBeVisible();
    await expect(board.getByRole("heading", { name: /tableau bas/i }).first()).toBeVisible();
  });
});

test.describe("hero statistics on a phone", () => {
  test("the table fits 360 px: picks and bans under the name, no sideways scroll", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/fr/esports/m7-world-championship");
    const heroes = page.locator("#tournament-heroes");
    const table = heroes.getByRole("table");
    await expect(table.getByRole("columnheader", { name: /présence/i })).toBeVisible();
    await expect(table.getByRole("columnheader", { name: /taux de victoire/i })).toBeVisible();
    await expect(table.getByRole("columnheader", { name: /^victoires/i })).toBeHidden();
    await expect(table.getByText(/^Picks \d+ · Bans \d+$/).first()).toBeVisible();
    const [scroll, client] = await table.evaluate((t) => [t.parentElement!.scrollWidth, t.parentElement!.clientWidth]);
    expect(scroll).toBeLessThanOrEqual(client + 1);
    await noSidewaysScroll(page);
  });
});

test.describe("M8 World Championship, filling in", () => {
  test("phone: every stage drawn, empty slots named", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/fr/esports/m8-world-championship");

    // Wildcard groups: one table per group, then the matches by group.
    const wildcard = section(page, /wildcard/i);
    await expect(wildcard.getByRole("table")).toHaveCount(2);
    await expect(wildcard.getByRole("tablist", { name: /matchs/i }).getByRole("tab", { name: /groupe a/i })).toBeVisible();

    // Swiss stage: rounds by record.
    const swiss = section(page, /phase suisse/i);
    const rounds = swiss.getByRole("tablist", { name: /phase suisse/i });
    await openTab(page, rounds, /tour 3/i);
    const panel = swiss.getByRole("tabpanel").filter({ visible: true });
    for (const record of [/bilan 2–0/i, /bilan 1–1/i, /bilan 0–2/i]) await expect(panel.getByRole("heading", { name: record })).toBeAttached();

    // Knockout: the rounds exist before the teams are known.
    const knockout = section(page, /phase à élimination/i);
    await expect(knockout.getByRole("tablist", { name: /tours/i }).getByRole("tab")).toHaveCount(8);
    await noSidewaysScroll(page);
  });

  test("desktop: the Swiss rounds side by side", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/fr/esports/m8-world-championship");
    const board = section(page, /phase suisse/i).getByRole("region", { name: /tours de la phase suisse/i });
    for (const n of [1, 2, 3, 4, 5]) await expect(board.getByRole("heading", { name: new RegExp(`^tour ${n}$`, "i") })).toBeVisible();
    await expect(board.getByRole("heading", { name: /bilan 2–2/i })).toBeAttached();
    await noSidewaysScroll(page);
  });
});
