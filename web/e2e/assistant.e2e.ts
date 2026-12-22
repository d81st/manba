import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

const ask = (question: string) => `/assistant?q=${encodeURIComponent(question)}`;

test.describe("the assistant's prepared answers", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("recognises a question in other words, shows the sources and goes on", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(ask("почему мусульмане не едят свинину"));
    const answer = page.locator("[data-answer=pork]");
    await expect(answer.getByRole("heading", { name: "Можно ли есть свинину?" })).toBeVisible();
    await expect(answer).toContainText("Коран 2:173");
    await expect(answer).toContainText("суннитский сборник");
    // The neighbouring ayahs and the rest of the sources open on demand.
    await answer.getByText("Что вокруг этого аята").first().click();
    await expect(answer.getByText("2:172").first()).toBeVisible();
    await answer.getByText("Ещё источники").click();
    await expect(answer.getByText("Коран 16:115")).toBeVisible();

    // A question of the list goes on from the answer.
    await answer.getByRole("link", { name: "Можно ли пить алкоголь?" }).click();
    await expect(page.locator("[data-answer=alcohol]")).toBeVisible();

    // A short question is read as going on with the one before.
    await page.goto(ask("обязателен ли хиджаб"));
    await page.getByLabel("Уточните или спросите другое").fill("а для пожилых женщин?");
    await page.locator("form", { has: page.locator("#follow-up") }).getByRole("button").click();
    await expect(page).toHaveURL(/after=hijab/);
    await expect(page.locator("[data-answer=hijab]")).toBeVisible();

    // From the answer to the search by words, and a question nobody prepared.
    await page.getByRole("link", { name: "Искать слова вопроса по всей библиотеке" }).click();
    await expect(page.locator("[data-answer]")).toHaveCount(0);
    await page.goto(ask("почему умирают дети"));
    await expect(page.getByRole("navigation", { name: "Возможно, вы спрашиваете:" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a person in trouble is told where to find help first", async ({ page }) => {
    await page.goto(ask("я больше не хочу жить"));
    await expect(page.locator("[data-answer=grief]")).toContainText("вы не одни");
    await expect(page.locator("[data-answer=suicide]")).toHaveCount(0);
  });

  test("the moderator corrects an answer and publishes it", async ({ page }) => {
    await page.goto("/admin/assistant");
    await page.getByRole("link", { name: /Готовые ответы/ }).click();
    const row = page.locator("li#justice");
    await expect(row).toContainText("на проверке");
    await row.getByText("Изменить", { exact: true }).click();
    await row.getByLabel("Условия и исключения").fill("5:8, такого нет");
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Проверьте адреса")).toBeVisible();
    await expect(row).toContainText("на проверке");
    await row.getByRole("button", { name: "Опубликовать" }).click();
    await expect(page.getByText("Сохранено.")).toBeVisible();
    await expect(row).toContainText("опубликовано");
    await row.getByRole("link", { name: "Посмотреть" }).click();
    await expect(page.locator("[data-answer=justice]")).toBeVisible();
    await expect(page.getByText("На проверке — видите только вы")).toHaveCount(0);
    // A published question is offered on the home page.
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Что говорится о справедливости?" })).toBeVisible();
  });
});
