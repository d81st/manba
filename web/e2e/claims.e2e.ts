import { expect, test } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

test.describe("«Правда ли, что…»", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("a guess shows the verdict and the texts, and the score is kept", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/claims");
    // The page does not give the answers away.
    await expect(page.locator("[data-claim=china]")).toBeVisible();
    await expect(page.getByText("Не нашлось ни в Коране")).toHaveCount(0);
    await page.locator("[data-claim=china]").getByRole("link", { name: "Нигде не нашлось" }).click();
    const answer = page.locator("article[data-claim=china]");
    await expect(answer).toContainText("Вы угадали");
    await expect(answer).toContainText("Не нашлось ни в Коране, ни в сборниках хадисов этого сайта");
    await expect(answer).toContainText("اطلبوا العلم ولو بالصين");

    await answer.getByRole("link", { name: "Следующее утверждение" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("в вине есть и польза?");
    await page.getByRole("link", { name: "Не в Коране, в хадисах" }).click();
    await expect(page.locator("article[data-claim=wine-benefit]").filter({ visible: true })).toContainText("Вы выбрали: Не в Коране, в хадисах");
    await expect(page.locator("article[data-claim=wine-benefit]").filter({ visible: true })).toContainText("Это есть в Коране");
    await expect(page.locator("article[data-claim=wine-benefit]").filter({ visible: true })).toContainText("Коран 2:219");

    // The first guess counts; the deck goes on from the next claim.
    await page.goto("/claims/wine-benefit?guess=quran");
    await expect(page.locator("article[data-claim=wine-benefit]").filter({ visible: true })).toContainText("Вы угадали");
    await page.goto("/claims");
    await expect(page.getByText("Угадано 1 из 2")).toBeVisible();
    await expect(page.locator("section[data-claim=virgins-72]")).toBeVisible();
    await page.getByRole("button", { name: "Начать заново" }).click();
    await expect(page.locator("section[data-claim=china]")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a harsh claim stands with its note and with the text that says otherwise", async ({ page }) => {
    await page.goto("/claims/stoning?guess=show");
    const answer = page.locator("article[data-claim=stoning]");
    await expect(answer).toContainText("Это не в Коране, а в хадисах");
    await expect(answer).toContainText("Тема, о которой спорят");
    await expect(answer).toContainText("Коран 24:2");
    await expect(answer).not.toContainText("Вы угадали");
    expect((await page.goto("/claims/no-such-claim"))?.status()).toBeLessThan(500);
  });

  test("the moderator corrects a claim and publishes it", async ({ page }) => {
    await page.goto("/admin/claims");
    const row = page.locator("li#china");
    await expect(row).toContainText("на проверке");
    await row.getByText("Изменить", { exact: true }).click();
    await row.getByLabel("Какие арабские слова искали").fill("");
    await row.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("Для вывода «не нашлось» напишите")).toBeVisible();
    await row.getByRole("button", { name: "Опубликовать" }).click();
    await expect(page.getByText("Сохранено.")).toBeVisible();
    await expect(row).toContainText("опубликовано");
    // The only published claim is the claim of the day.
    await page.goto("/");
    await expect(page.locator("section[data-claim=china]")).toContainText("Утверждение дня");
  });
});
