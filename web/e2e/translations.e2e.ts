import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

test.describe("whose translation it is", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("every translation has a mark: a published one with its name, a working one as such", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/hadith/bukhari/13");
    await expect(page.locator("li:target [data-translation=published]")).toHaveText(["Изданный перевод · HadeethEnc.com", "Изданный перевод · HadeethEnc.com · на английский"]);
    await page.goto("/hadith/bukhari/4432");
    const marks = page.locator("li:target [data-translation=working]");
    await expect(marks).toHaveText(["Рабочий перевод · специалистом не проверен", "Рабочий перевод · специалистом не проверен · на английский"]);
    await expect(page.locator("li:target p[lang=en]").first()).toContainText("The calamity, the whole calamity");
    const mark = marks.first();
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

  test("a hadith is in the language of the site, the other one opens on a press", async ({ page }) => {
    await page.goto("/hadith/bukhari/2730");
    const hadith = page.locator("li:target");
    await expect(hadith.locator("p[data-text][lang=ru]")).toContainText("они наш враг и те, кого мы подозреваем");
    await expect(hadith.locator("p[data-text][lang=en]")).toBeHidden();
    await hadith.getByText("Перевод по-английски").click();
    await expect(hadith.locator("p[data-text][lang=en]")).toContainText("the ones we suspect");
  });

  test("an ayah of a topic has its translation, and the others open to compare", async ({ page }) => {
    await page.goto("/admin/review");
    await page.getByRole("link", { name: /Предопределение \(кадар\)/ }).first().click();
    await page.waitForURL(/review\/\d+/);
    await page.locator("main").filter({ visible: true }).getByText("Как будет на сайте").click();
    await page.waitForURL(/\/topics\/qadar-and-free-will/);
    const texts = page.locator("#texts").filter({ visible: true });
    await expect(texts.locator("[data-translation=published]").first()).toHaveText("Изданный перевод · Центр «Рувад»");
    await expect(texts.locator("p[lang=ru]").first()).not.toBeEmpty();
    const others = texts.locator("summary", { hasText: "Другие переводы: Г. С. Саблуков, Абу Адель" }).filter({ visible: true }).first();
    await others.click();
    await expect(texts.getByText("Изданный перевод · Г. С. Саблуков").filter({ visible: true }).first()).toBeVisible();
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
    await expect(position).toContainText("Перевод цитат: Рабочий перевод");
    const table = page.locator("#circumstances [data-quotes]").filter({ visible: true }).first();
    await table.locator("summary").click();
    const row = table.locator("li", { hasText: "ما أزال أجد ألم الطعام" });
    await expect(row.locator("p[lang=ru]")).toContainText("я всё ещё чувствую боль");
    await expect(row.locator("p[lang=en]")).toContainText("I still feel the pain");
  });

  test("a link of «Истоки и связи» shows both readings, their quotations translated and leading to the source", async ({ page }) => {
    await page.goto("/admin/origins");
    const main = page.locator("main").filter({ visible: true });
    await main.getByText("Предпросмотр с черновиками").click();
    await page.waitForURL(/\/origins\?drafts=1/);
    await main.getByRole("link", { name: /хадис-кудси у Муслима/ }).click();
    await page.waitForURL(/\/origins\/sick-visited-matthew-25\?drafts=1/);
    await expect(main).toContainText("«أتمرض يا رب؟» — «Разве Ты болеешь, Господи?»");
    await expect(main).toContainText("Перевод цитат: Рабочий перевод");
    await expect(main).toContainText("«A Dictionary of Islam», Лондон, 1895, с. 56");
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await main.getByRole("link", { name: "أتمرض يا رب؟" }).click();
    await page.waitForURL(/\/hadith\/ahmad\/9242\?hl=/);
  });
});
