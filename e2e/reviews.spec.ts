import { expect, test } from "@playwright/test";
import { enterDemo } from "./steps";

test("a client rates a past visit and the salon's rating changes", async ({ page }) => {
  const count = page.locator("#opinie").getByText(/^na 5, \d+ opini/);

  await page.goto("/salon/spokojne-dlonie");

  const before = await count.innerText();

  await enterDemo(page, "Klient");
  await expect(page).toHaveURL("/konto");

  const visit = page
    .getByRole("listitem")
    .filter({ hasText: "Spokojne Dłonie" })
    .filter({ hasText: "Oceń wizytę" });

  await visit.getByRole("button", { name: /^Oceń wizytę/ }).click();
  await page.getByRole("button", { name: "Dodaj opinię" }).click();
  await expect(page.getByText("Najpierw wybierz liczbę gwiazdek.")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("radio", { name: /^4 na 5/ }).check();
  await page.getByRole("button", { name: "Dodaj opinię" }).click();
  await expect(page.getByText(/^Dziękujemy\. Opinia jest już na stronie/)).toBeVisible();

  await page.goto("/salon/spokojne-dlonie");
  await expect(count).not.toHaveText(before);
});

test("search engines get the public pages and stay out of private ones", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const robots = await (await request.get("/robots.txt")).text();

  expect(sitemap).toContain("/salon/zaklad-brzytwa</loc>");
  expect(sitemap).not.toContain("/panel");
  expect(robots).toContain("Disallow: /panel/");
  expect(robots).toContain("Disallow: /konto");
});
