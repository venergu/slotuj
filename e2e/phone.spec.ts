import { devices, expect, test } from "@playwright/test";
import { goToDeposit, newPerson, pay, pickLastWindow } from "./steps";

test.use({ ...devices["Pixel 7"], channel: "chrome" });

test("a guest books on a phone", async ({ page }) => {
  await page.goto("/salon/kosmyk");
  await pickLastWindow(page);
  await goToDeposit(page);
  await pay(page, newPerson("Jan Kos"));

  const width = await page.evaluate(() => document.documentElement.scrollWidth);

  expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});
