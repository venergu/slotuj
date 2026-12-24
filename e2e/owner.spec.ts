import { expect, test } from "@playwright/test";
import { enterDemo, freeWindows, newPerson, signUp } from "./steps";

test("the owner cannot give a day off while visits are booked", async ({ page }) => {
  await enterDemo(page, "Właścicielka");
  await expect(page).toHaveURL("/panel/kalendarz");
  await page.goto("/panel/grafik");
  await page.getByRole("button", { name: "Następny tydzień" }).click();

  const shift = page.getByRole("button", { name: /^Kuba Wrona, pon\. .*, zmień$/ });

  await shift.click();
  await page.getByRole("button", { name: "Daj wolne" }).click();
  await expect(page.getByText(/trzeba najpierw przełożyć/)).toBeVisible();
  await expect(shift).toBeVisible();
});

test("a new salon goes from opening to a booking page and its own employee", async ({
  page,
  browser,
}) => {
  const salon = `Salon ${crypto.randomUUID().slice(0, 8)}`;

  await page.goto("/zaloz-salon");
  await signUp(page, newPerson("Iga Maj"));
  await page.getByLabel("Nazwa salonu").fill(salon);
  await page.getByLabel("Ulica i numer").fill("ul. Polna 3");
  await page.getByLabel("Miasto").fill("Sopot");
  await page.getByRole("button", { name: "Załóż salon" }).click();
  await expect(page).toHaveURL("/panel/salon");

  await page.goto("/panel/uslugi");
  await page.getByLabel("Nazwa").fill("Strzyżenie");
  await page.getByLabel("Czas, min").fill("45");
  await page.getByLabel("Cena, zł").fill("90");
  await page.getByLabel("Zaliczka, zł").fill("20");
  await page.getByRole("checkbox", { name: "Iga" }).check();
  await page.locator("form").getByRole("button", { name: "Dodaj usługę" }).click();
  await page.getByLabel("Strzyżenie: rezerwacja online").click();

  await page.goto("/panel/salon");
  await page.getByRole("button", { name: "Opublikuj salon" }).click();
  await expect(page.getByRole("heading", { name: "Salon jest w katalogu" })).toBeVisible();

  await page.getByRole("button", { name: "Zaproś do logowania: Iga Maj" }).click();

  const link = await page.getByLabel("Link z zaproszeniem").inputValue();
  const employee = await (await browser.newContext()).newPage();

  await employee.goto(link);
  await expect(employee.getByText(`${salon} zaprasza: Iga Maj`)).toBeVisible();
  await signUp(employee, newPerson("Iga Maj"));
  await employee.getByRole("button", { name: "Dołącz do zespołu" }).click();
  await expect(employee.getByRole("heading", { name: "Mój dzień" })).toBeVisible();

  const guest = await (await browser.newContext()).newPage();

  await guest.goto("/");
  await guest.getByLabel("Czego szukasz?").fill(salon);
  await guest.getByRole("link", { name: salon }).click();
  await expect(freeWindows(guest).first()).toBeVisible();
});
