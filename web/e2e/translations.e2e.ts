import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

test.describe("whose translation it is", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("every translation has a mark: a published one with its name, a working one as such", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/hadith/bukhari/13");
    await expect(page.locator("li:target [data-translation=published]")).toHaveText("Изданный перевод · HadeethEnc.com");
    await page.goto("/hadith/bukhari/4432");
    const mark = page.locator("li:target [data-translation=working]");
    await expect(mark).toHaveText("Рабочий перевод · Claude (ИИ) · специалистом не проверен");
    await page.goto("/quran/112");
    await expect(page.locator("[data-translation=published]").filter({ visible: true }).first()).toHaveText("Изданный перевод · Центр «Рувад»");
    await page.goto("/external/tanakh/1/1");
    await expect(page.locator("[data-translation=published]").filter({ visible: true })).toHaveText("Изданный перевод · Синодальный, 1876");

    // The text streams in and the page scrolls to it: press when it has settled.
    await page.goto("/hadith/bukhari/4432", { waitUntil: "networkidle" });
    await mark.click();
    await expect(page).toHaveURL(/\/translations#working$/);
    await expect(page.locator("#working")).toContainText("Цитаты в темах");
    await expect(page.locator("#published")).toContainText("Г. С. Саблуков");
    expect(errors).toEqual([]);
  });

  test("a topic shows the Russian of its Arabic quotations, marked as a working translation", async ({ page }) => {
    await page.goto("/admin/review");
    await page.getByRole("link", { name: /Последняя болезнь пророка/ }).first().click();
    await page.waitForURL(/review\/\d+/);
    const main = page.locator("main").filter({ visible: true });
    await expect(main).toContainText("Все арабские цитаты найдены в книгах (39/39)");
    await expect(main).toContainText("«Встаньте и уйдите от меня»");
    await main.getByText("Как будет на сайте").click();
    await page.waitForURL(/\/topics\/last-illness/);
    const position = page.locator("#position-0-0").filter({ visible: false }).or(page.locator("#position-0-0")).first();
    await expect(position).toContainText("«قوموا عني» — «Встаньте и уйдите от меня»");
    await expect(position).toContainText("Перевод цитат: Рабочий перевод · Claude (ИИ)");
  });
});
