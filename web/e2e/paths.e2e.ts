import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

test.describe("«Путь за 5 минут»", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("a path goes step by step, remembers the place and leads on", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/paths");
    const card = page.getByRole("link", { name: /Иисус в Коране/ });
    await expect(card).toContainText("7 шагов · ≈ 3 мин");
    await expect(card).toContainText("Начать");
    await card.click();
    const step = (n: number | string) => page.locator(`article[data-path=jesus][data-step="${n}"]`);
    await expect(step(1)).toContainText("Весть Марьям");
    await expect(step(1)).toContainText("Коран 3:45");
    await step(1).getByRole("link", { name: "Дальше" }).click();
    await expect(step(2)).toContainText("Коран 19:19–21");
    await step(2).getByRole("link", { name: "Дальше" }).click();
    await expect(step(3)).toContainText("Он говорит о себе");

    // The place is kept: the list goes on from the third step.
    await page.goto("/paths");
    await expect(page.getByRole("link", { name: /Иисус в Коране/ })).toContainText("Продолжить с шага 3");

    await page.goto("/paths/jesus?step=7");
    await step(7).getByRole("link", { name: "Завершить" }).click();
    await expect(step("done")).toContainText("Путь пройден");
    await expect(step("done").getByRole("link", { name: "Что Коран говорит о Троице?" })).toBeVisible();
    await page.goto("/paths");
    await expect(page.getByRole("link", { name: /Иисус в Коране/ })).toContainText("Пройдено");
    expect(errors).toEqual([]);
  });

  test("both sides and both hadith of a disputed step are shown at once", async ({ page }) => {
    await page.goto("/paths/pillars?step=1");
    await expect(page.locator("article[data-path=pillars]")).toContainText("суннитский сборник");
    await expect(page.locator("article[data-path=pillars]")).toContainText("шиитский сборник");
    await page.goto("/paths/war?step=5");
    const war = page.locator('article[data-path=war][data-step="5"]');
    await expect(war).toContainText("запретил убивать женщин и детей");
    await expect(war).toContainText("Они — из них");
    await page.goto("/paths/comfort?step=done");
    await expect(page.locator("article[data-path=comfort]")).toContainText("вы не одни");
  });

  test("the moderator corrects a path and publishes it", async ({ page }) => {
    await page.goto("/admin/paths");
    const row = page.locator("li#adam");
    await row.getByText("Изменить", { exact: true }).click();
    const steps = row.getByLabel("Шаги");
    const before = await steps.inputValue();
    await steps.fill(`${before}\nЛишний шаг | 300:1`);
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Проверьте шаги")).toBeVisible();
    // The form is open again with the text of the site; the refused one is offered back.
    await expect(row.getByLabel("Шаги")).toHaveValue(before);
    await row.getByRole("button", { name: "Вернуть правку" }).click();
    await expect(row.getByLabel("Шаги")).toHaveValue(/Лишний шаг/);
    await row.getByLabel("Шаги").fill(before);
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Сохранено.")).toBeVisible();
    await row.getByRole("button", { name: "Опубликовать" }).click();
    await expect(row).toContainText("опубликовано");
  });
});
