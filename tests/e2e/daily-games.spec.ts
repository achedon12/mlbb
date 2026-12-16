import { expect, test, type Page } from "@playwright/test";

/**
 * Pick & Ban, Draft Spy and Exact Gold, played to the end on a phone with
 * the day's puzzle: the answers come from the very file the page asked for.
 */
test.use({ viewport: { width: 360, height: 740 }, permissions: ["clipboard-read", "clipboard-write"] });

async function open<P>(page: Page, id: string): Promise<P> {
  const answer = page.waitForResponse((r) => new RegExp(`/daily-games/${id}-\\d{4}-\\d{2}-\\d{2}\\.json$`).test(r.url()));
  await page.goto(`/fr/${id}`);
  return (await (await answer).json()) as P;
}

async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

async function shareText(page: Page) {
  await page.getByRole("button", { name: /partager mon résultat/i }).click();
  await expect(page.getByText(/résultat copié/i)).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

test("Pick & Ban: a mistake closes its cell, the grid is scored, kept and shared", async ({ page, request }) => {
  const index = (await (await request.get("/fr/search.json")).json()) as { type: string; title: string; href: string }[];
  const names = new Map(index.filter((e) => e.type === "hero").map((e) => [e.href.replace(/^\/heroes\//, ""), e.title]));
  const puzzle = await open<{ bans: string[]; answers: string[][]; solution: string[] }>(page, "pick-ban");
  const field = page.getByRole("combobox", { name: /nom d'un héros/i });
  await expect(field).toBeVisible();
  await noSidewaysScroll(page);

  const pick = async (slug: string) => {
    await field.fill(names.get(slug)!);
    await page.getByRole("option", { name: names.get(slug)!, exact: true }).click();
  };
  // A banned hero is not offered.
  await field.fill(names.get(puzzle.bans[0])!);
  await expect(page.getByRole("option", { name: names.get(puzzle.bans[0])!, exact: true })).toHaveCount(0);

  const taken = new Set([...puzzle.solution, ...puzzle.bans, ...puzzle.answers[0]]);
  await pick([...names.keys()].find((s) => !taken.has(s))!);
  await expect(page.getByText(/c'est non/i)).toBeVisible();
  for (const slug of puzzle.solution.slice(1)) await pick(slug);

  await expect(page.getByRole("heading", { name: "8 sur 9" })).toBeVisible();
  const text = await shareText(page);
  expect(text).toContain("8/9");
  expect(text).toContain("🟥🟩🟩\n🟩🟩🟩\n🟩🟩🟩");
  await noSidewaysScroll(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "8 sur 9" })).toBeVisible();
  await expect(page.getByRole("region", { name: /jeu du jour suivant/i }).getByRole("link")).toHaveAttribute("href", /\/fr\/draft-spy$/);
});

test("Draft Spy: a wrong team tells how many are right, the right one wins", async ({ page }) => {
  const puzzle = await open<{ suspects: string[][]; answer: string[] }>(page, "draft-spy");
  const rows = page.locator("main fieldset");
  await expect(rows).toHaveCount(5);
  await noSidewaysScroll(page);
  const at = puzzle.answer.map((slug, i) => puzzle.suspects[i].indexOf(slug));
  const accuse = page.getByRole("button", { name: /accuser cette équipe/i });
  await expect(accuse).toBeDisabled();
  for (let i = 0; i < 5; i++) await rows.nth(i).getByRole("button").nth(i === 0 ? (at[0] + 1) % 3 : at[i]).click();
  await accuse.click();
  await expect(page.getByText(/héros justes : 4 sur 5/i)).toBeVisible();
  await expect(accuse).toBeDisabled();
  await rows.nth(0).getByRole("button").nth(at[0]).click();
  await accuse.click();
  await expect(page.getByRole("heading", { name: /draft démasquée/i })).toBeVisible();
  expect(await shareText(page)).toContain("2/3\n🟥🟩🟩🟩🟩\n🟩🟩🟩🟩🟩");
});

test("Exact Gold: the gap after a try, then the exact amount; practice gives another game", async ({ page }) => {
  const puzzle = await open<{ items: { slug: string; price: number }[]; answer: string[]; budget: number }>(page, "exact-gold");
  const items = page.locator("main ul button[aria-pressed]");
  await expect(items).toHaveCount(puzzle.items.length);
  await noSidewaysScroll(page);
  const at = puzzle.answer.map((slug) => puzzle.items.findIndex((o) => o.slug === slug));
  const other = puzzle.items.findIndex((o) => !puzzle.answer.includes(o.slug));
  const pay = page.getByRole("button", { name: /^payer/i });
  for (const i of [other, at[1], at[2]]) await items.nth(i).click();
  await pay.click();
  await expect(page.getByRole("list", { name: /vos essais/i }).getByText(/or de trop|il manque/i)).toBeVisible();
  await items.nth(other).click();
  await items.nth(at[0]).click();
  await pay.click();
  await expect(page.getByRole("heading", { name: /compte exact/i })).toBeVisible();

  await page.getByRole("button", { name: "Entraînement", exact: true }).click();
  await expect(page.getByText(/entraînement · partie \d+/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /^payer/i })).toBeVisible();
});

test("the games hub links every game", async ({ page }) => {
  await page.goto("/fr/games");
  for (const game of ["pick-ban", "draft-spy", "exact-gold", "mlbbdle", "quiz"])
    await expect(page.locator("main").first().locator(`a[href="/fr/${game}"]`).first()).toBeVisible();
  await noSidewaysScroll(page);
});
