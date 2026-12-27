import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";

// The switch loads the page anew, so that words drawn before it do not stay in
// the other language: the mark on the old document must go.
async function switchTo(page: Page, language: string) {
  await page.evaluate(() => document.body.setAttribute("data-before-switch", ""));
  await page.getByRole("button", { name: language }).click();
  await expect(page.locator("body[data-before-switch]")).toHaveCount(0);
  await page.waitForLoadState();
}

test("the interface switches to English and back to Russian", async ({ page }) => {
  await signIn(page);
  // The login card stays in the document after the move to the home page, so the
  // same tagline exists twice. The check is about the one on screen.
  await expect(page.getByText("Энциклопедия ислама по первоисточникам").filter({ visible: true })).toBeVisible();
  await switchTo(page, "English");
  await expect(page.getByText("An encyclopedia of Islam from primary sources").filter({ visible: true })).toBeVisible();
  await page.goto("/quran/2");
  await expect(page.getByLabel("Ayah").filter({ visible: true })).toBeVisible();
  // Until the reader chooses, the translation is in the language of the interface.
  await expect(page.locator("#\\32 -255 p[lang=en]")).toHaveCount(1);
  await expect(page.locator("#\\32 -255 p[lang=ru]")).toHaveCount(0);
  await page.goto("/assistant?q=2:255");
  await expect(page.locator("main li p[lang=en]")).toHaveCount(1);
  await expect(page.locator("main li p[lang=ru]")).toHaveCount(0);
  // A hadith too: English first, the Russian on a press; English words are searched.
  await page.goto("/hadith/bukhari/13");
  const hadith = page.locator("li:target");
  await expect(hadith.locator("p[data-text][lang=en]")).toBeVisible();
  await expect(hadith.locator("p[data-text][lang=ru]")).toBeHidden();
  await hadith.getByText("Translation into Russian").click();
  await expect(hadith.locator("p[data-text][lang=ru]")).toBeVisible();
  await page.goto("/hadith/search?q=expel polytheists");
  const hit = page.locator("main li").filter({ visible: true, hasText: "4431" }).first();
  await expect(hit.locator("p[lang=en] mark").first()).toHaveText(/expel/i);
  // And the quotations of a topic, whose own text is in Russian.
  await page.goto("/admin/review");
  await page.getByRole("link", { name: /Изгнание иудеев и христиан из Аравии/ }).first().click();
  await page.waitForURL(/review\/\d+/);
  await page.locator("main").filter({ visible: true }).getByText("How it will look on the site").click();
  await page.waitForURL(/\/topics\/arabia-expulsion/);
  await expect(page.locator("#circumstances").filter({ visible: true })).toContainText("— «And he deported all the Jews of Medina»");
  await page.goto("/quran/2");
  await switchTo(page, "Русский");
  await expect(page.getByLabel("Аят").filter({ visible: true })).toBeVisible();
  await expect(page.getByLabel("Ayah")).toHaveCount(0);
});
