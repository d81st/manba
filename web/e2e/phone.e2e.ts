import { expect, test } from "@playwright/test";
import { collectErrors, settled, signIn } from "./helpers";

// A phone, and the same phone with the large-screen setting: narrower than any plain one.
for (const viewport of [{ width: 384, height: 700 }, { width: 256, height: 467 }]) {
  test.describe(`a phone ${viewport.width} wide`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true });

    test("the round buttons leave while reading and bring the menu on the way up", async ({ page }) => {
      await signIn(page);
      await page.goto("/quran/2");
      const menu = page.locator(".corner-button").filter({ has: page.locator("svg.lucide-menu") });
      const bookmark = page.getByRole("button", { name: "Добавить закладку" });
      await expect(bookmark).toBeVisible();
      await expect(menu).toBeHidden(); // the header with its own button is on screen
      // The very first move may come before the scripts of the page: a reader just moves again.
      await expect(async () => {
        await page.touchscreen.tap(5, 200);
        await page.evaluate(() => window.scrollBy(0, 750));
        await expect(bookmark).toHaveCSS("opacity", "0", { timeout: 1000 });
      }).toPass({ timeout: 10_000 });
      await page.evaluate(() => window.scrollBy(0, -200));
      await expect(bookmark).toHaveCSS("opacity", "1");
      await menu.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.goBack();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page).toHaveURL(/\/quran\/2$/);
    });

    test("a page opened at its middle keeps the round buttons", async ({ page }) => {
      await signIn(page);
      await page.goto("/quran/2#2-100");
      await expect(page.locator("[id='2-100']")).toBeInViewport();
      await settled(page);
      await expect(page.getByRole("button", { name: "Добавить закладку" })).toHaveCSS("opacity", "1");
      await expect(page.locator(".corner-button").filter({ has: page.locator("svg.lucide-menu") })).toBeVisible();
    });

    test("no page is wider than the screen", async ({ page }) => {
      await signIn(page);
      const errors = collectErrors(page);
      for (const path of ["/", "/quran/2", "/quran/map", "/topics", "/assistant", "/admin/terms/new", "/admin/videos/new", "/admin/origins", "/admin/sira"]) {
        await page.goto(path);
        await expect(page.locator("main h1").first(), path).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(viewport.width + 1);
      }
      expect(errors).toEqual([]);
    });
  });
}
