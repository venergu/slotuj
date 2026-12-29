import { expect, test } from "@playwright/test";
import { chooseVisit, enterDemo, freeWindows } from "./steps";

test("a freed slot opens the salon with that hour already chosen", async ({ page }) => {
  await enterDemo(page, "Klient");

  const waits = page.getByRole("region", { name: "Czekasz na okienko" });

  await expect(waits.getByText("Jeszcze nic się nie zwolniło").first()).toBeVisible();

  const link = waits.getByRole("link", { name: /^Zarezerwuj/ }).first();
  const hour = (await link.innerText()).replace("Zarezerwuj ", "");

  await link.click();
  await expect(page).toHaveURL(/\/salon\/spokojne-dlonie\?/);
  await expect(freeWindows(page).and(page.locator('[aria-pressed="true"]'))).toHaveText(hour);
});

test("a client waits for a full part of a day and gives it up", async ({ page }) => {
  await page.goto("/salon/zaklad-brzytwa");
  await chooseVisit(page, "Strzyżenie męskie", "Kuba Wrona");
  await expect(page.getByRole("link", { name: "Zaloguj się, żeby czekać" })).toBeVisible();

  await enterDemo(page, "Klient");
  await expect(page).toHaveURL("/konto");

  const mine = page
    .getByRole("region", { name: "Czekasz na okienko" })
    .getByRole("listitem")
    .filter({ hasText: "Strzyżenie i broda" });

  await expect(mine).toHaveCount(0);

  await page.goto("/salon/zaklad-brzytwa");
  await chooseVisit(page, "Strzyżenie i broda", "Kuba Wrona");
  await page.getByRole("button", { name: "Czekam na okienko" }).click();
  await expect(page.getByText("Czekasz na to okienko.")).toBeVisible();

  await page.getByRole("link", { name: "Zobacz w Moich wizytach" }).click();
  await expect(mine).toHaveCount(1);
  await mine.getByRole("button", { name: /^Nie czekam/ }).click();
  await expect(mine).toHaveCount(0);
});

test("the owner sees that somebody waits, without a name", async ({ page }) => {
  await enterDemo(page, "Klient");

  const waits = page.getByRole("region", { name: "Czekasz na okienko" });
  const mine = waits.getByRole("listitem").filter({ hasText: "Kuba Wrona" }).first();

  await expect(mine).toContainText("Strzyżenie męskie");

  const day = /, (\d+) /.exec(await mine.getByText(/^\S+, \d+ /).innerText())?.[1];

  await enterDemo(page, "Właścicielka");
  await expect(page).toHaveURL(/\/panel/);
  await page.goto("/panel/kalendarz");

  const dayButton = page.getByRole("button", { name: new RegExp(`\\. ${day}$`) });
  const nextWeek = page.getByRole("link", { name: "Następny tydzień" });

  await expect(nextWeek).toBeVisible();
  if ((await dayButton.count()) === 0) await nextWeek.click();

  await dayButton.click();

  const waiting = page.getByRole("region", { name: /^Na okienko czek/ });

  await expect(waiting).toContainText("Strzyżenie męskie, Kuba Wrona");
  await expect(waiting).not.toContainText("Wiktor");
});

test("a client books the same service again from a past visit", async ({ page }) => {
  await enterDemo(page, "Klient");

  const again = page.locator('a[href^="/salon/zaklad-brzytwa?usluga="]').first();

  await expect(again).toHaveAccessibleName(/^Umów ponownie: /);

  const label = await again.getAttribute("aria-label");
  const service = label?.replace("Umów ponownie: ", "").split(",")[0];

  await again.click();
  await expect(page).toHaveURL(/\/salon\/zaklad-brzytwa\?usluga=/);
  await expect(
    page.getByRole("button", { name: `Usługa: ${service}, zmień` }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Osoba: (Kuba|Marta|Igor), zmień$/ })).toBeVisible();
});

test("pages cannot be put in a frame on another site", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});
