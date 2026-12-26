import { expect, type Page } from "@playwright/test";

type Person = { name: string; email: string };

export function newPerson(name: string): Person {
  return { name, email: `${crypto.randomUUID()}@example.com` };
}

export function freeWindows(page: Page) {
  return page
    .getByRole("region", { name: "Wolne terminy" })
    .getByRole("button", { name: /, \d{2}:\d{2}$/ });
}

export async function chooseVisit(page: Page, service: string, person = "Ktokolwiek") {
  await page.getByRole("button", { name: service }).first().click();
  await expect(page.getByRole("heading", { name: "U kogo?" })).toBeVisible();
  await page.getByRole("button", { name: person }).click();
  await expect(freeWindows(page).first()).toBeVisible();
}

export async function pickLastWindow(page: Page): Promise<string> {
  const last = freeWindows(page).last();
  const label = await last.getAttribute("aria-label");

  if (!label) throw new Error("Expected a window with a date and an hour");

  await last.click();

  return label;
}

export async function goToDeposit(page: Page) {
  await page.getByRole("button", { name: /^Przejdź/ }).click();
}

export async function pay(page: Page, { name, email }: Person) {
  await page.getByLabel("Imię i nazwisko").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: /^Zapłać \d+ zł$/ }).click();
  await expect(page.getByRole("heading", { name: "Okienko jest Twoje" })).toBeVisible();
}

export async function signUp(page: Page, { name, email }: Person) {
  await page.getByLabel("Imię i nazwisko").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: /^Hasło/ }).fill("dobre-haslo-1");
  await page.getByRole("button", { name: "Zarejestruj się" }).click();
}

export async function enterDemo(page: Page, role: "Właścicielka" | "Pracownik" | "Klient") {
  await page.goto("/demo");
  await page.getByRole("button", { name: role }).click();
}
