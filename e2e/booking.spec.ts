import { expect, test, type Page } from "@playwright/test";
import { chooseVisit, freeWindows, goToDeposit, newPerson, pay, pickLastWindow } from "./steps";

const BRZYTWA = "/salon/zaklad-brzytwa?usluga=cut";
const TOO_LATE = /Ktoś był o chwilę szybszy/;

async function openCalendarOf(page: Page, person: string) {
  await page.goto(BRZYTWA);
  await page.getByRole("button", { name: person }).click();
  await expect(freeWindows(page).first()).toBeVisible();
}

test("a guest finds a salon in the catalogue and books a window", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Czego szukasz?").fill("Brzytwa");
  await page.getByRole("link", { name: "Zakład Brzytwa" }).click();
  await chooseVisit(page, "Strzyżenie męskie", "Kuba Wrona");

  const window = await pickLastWindow(page);

  await goToDeposit(page);
  await pay(page, newPerson("Ewa Lis"));

  await openCalendarOf(page, "Kuba Wrona");
  await expect(page.getByRole("button", { name: window })).toHaveCount(0);
});

test("each stage of the booking has its own screen and the Back button works", async ({ page }) => {
  const heading = (name: string | RegExp) => page.getByRole("heading", { level: 1, name });

  await page.goto("/");
  await page.getByRole("link", { name: "Ostry Kant" }).click();
  await expect(heading("Co robimy?")).toBeVisible();
  await expect(freeWindows(page)).toHaveCount(0);

  await chooseVisit(page, "Fade", "Olaf Cis");
  await expect(heading("Kiedy?")).toBeVisible();

  await page.goBack();
  await expect(heading("U kogo?")).toBeVisible();
  await page.goBack();
  await expect(heading("Co robimy?")).toBeVisible();

  await chooseVisit(page, "Fade", "Olaf Cis");

  const window = await pickLastWindow(page);

  await goToDeposit(page);
  await expect(heading(/^Wpłać/)).toBeVisible();

  await page.goBack();
  await expect(heading("Kiedy?")).toBeVisible();
  await expect(page.getByRole("button", { name: window })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Usługa: Fade, zmień" }).click();
  await expect(heading("Co robimy?")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Fade/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the payment screen never asks for a card", async ({ page }) => {
  await openCalendarOf(page, "Igor Sowa");
  await pickLastWindow(page);
  await goToDeposit(page);
  await expect(page.getByText("Płatność próbna", { exact: true })).toBeVisible();
  await expect(page.getByText("Nie podawaj tu danych karty")).toBeVisible();

  const fields = page.locator("input, textarea, select, iframe, [contenteditable]");

  await expect(fields).toHaveCount(2);
  await expect(page.getByLabel("Imię i nazwisko")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});

test("only one of two people gets the same window", async ({ page, browser }) => {
  const other = await (await browser.newContext()).newPage();
  const pages = [page, other];

  for (const each of pages) await openCalendarOf(each, "Marta Lis");

  const [first, second] = await Promise.all(pages.map(pickLastWindow));

  expect(second).toBe(first);

  await Promise.all(pages.map(goToDeposit));

  const outcomes = await Promise.all(
    pages.map(async (each) => {
      const deposit = each.getByRole("heading", { name: /^Wpłać/ });
      const refusal = each.getByText(TOO_LATE).filter({ visible: true });

      await expect(deposit.or(refusal).first()).toBeVisible();

      return (await deposit.isVisible()) ? "held" : "taken";
    }),
  );

  expect(outcomes.sort()).toEqual(["held", "taken"]);
});
