import { expect, test } from "@playwright/test";
import { chooseVisit, enterDemo, goToDeposit, newPerson, pay, pickLastWindow, signUp } from "./steps";

test("a client signs up, books a visit and cancels it with a refund", async ({ page }) => {
  const client = newPerson("Ola Zięba");

  await page.goto("/rejestracja");
  await signUp(page, client);
  await expect(page.getByText("Nie masz zaplanowanych wizyt.")).toBeVisible();

  await page.goto("/salon/salon-fala");
  await chooseVisit(page, "Strzyżenie", "Ktokolwiek");
  await pickLastWindow(page);
  await goToDeposit(page);
  await pay(page, client);

  await page.goto("/konto");
  await page.getByRole("button", { name: "Odwołaj" }).click();
  await expect(page.getByText(/Zwrócimy całą zaliczkę/)).toBeVisible();
  await page.getByRole("button", { name: "Tak, odwołaj" }).click();
  await expect(page.getByText(/^Odwołana, zwrócono \d+ zł$/)).toBeVisible();
  await expect(page.getByText("Nie masz zaplanowanych wizyt.")).toBeVisible();
});

test("private pages are closed to guests and to other roles", async ({ page }) => {
  for (const path of ["/konto", "/panel/kalendarz", "/moj-dzien"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/logowanie");
  }

  await enterDemo(page, "Pracownik");
  await expect(page).toHaveURL("/moj-dzien");
  await page.goto("/panel/kalendarz");
  await expect(page).toHaveURL("/moj-dzien");
});
