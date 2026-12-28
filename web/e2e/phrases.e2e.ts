import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

test.describe("«Откуда эта фраза?»", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("a guess opens the whole passage and the words like it elsewhere", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/phrases");
    const question = page.locator("section[data-phrase=camel-gospel]");
    await expect(question).toContainText("удобнее верблюду пройти сквозь игольные уши");
    await question.getByRole("link", { name: "Коран", exact: true }).click();
    const answer = page.locator("article[data-phrase=camel-gospel]");
    await expect(answer).toContainText("Это Библия");
    await expect(answer).toContainText("Почти: похожие слова есть и там");
    await expect(answer).toContainText("От Матфея 19:24");
    await expect(answer).toContainText("Что вокруг этого стиха");
    await expect(answer).toContainText("Коран 7:40");

    await answer.getByRole("link", { name: "Следующая фраза" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Доброе слово и прощение лучше");
    await page.locator("section[data-phrase=good-word]").filter({ visible: true }).getByRole("link", { name: "Коран", exact: true }).click();
    await expect(page.locator("article[data-phrase=good-word]")).toContainText("Вы угадали");
    await page.goto("/phrases");
    await expect(page.getByText("Угадано 1 из 2")).toBeVisible();
    await expect(page.locator("section[data-phrase=burrow]")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a harsh phrase is shown with its note and what stands around it", async ({ page }) => {
    await page.goto("/phrases/infants");
    await expect(page.locator("section[data-phrase=infants]")).toContainText("вырванная из текста");
    for (const [slug, around] of [["infants", "Дочь Вавилона, опустошительница"], ["kill-quran", "не преступайте пределов"], ["swords", "Не желайте встречи с врагом"]]) {
      await page.goto(`/phrases/${slug}?guess=show`);
      const answer = page.locator(`article[data-phrase=${slug}]`);
      await expect(answer, slug).toContainText("Жёсткая фраза. Такие есть во всех трёх источниках.");
      await expect(answer, slug).toContainText(around);
    }
  });

  test("the moderator cannot save words that are not in the text", async ({ page }) => {
    await page.goto("/admin/phrases");
    const row = page.locator("li#good-word");
    await row.getByText("Изменить", { exact: true }).click();
    await row.getByLabel("Фраза", { exact: true }).fill("Доброе слово лучше золота");
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Такой фразы нет в русском переводе")).toBeVisible();
    await expect(row).toContainText("Доброе слово и прощение лучше пожертвования");
    await row.locator("[data-draft]").getByRole("button", { name: "Удалить" }).click();
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Сохранено.")).toBeVisible();
    await row.getByRole("button", { name: "Опубликовать" }).click();
    await expect(row).toContainText("опубликовано");
  });
});
