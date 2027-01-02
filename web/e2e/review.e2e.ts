import { expect, test } from "@playwright/test";
import { collectErrors, settled, signIn } from "./helpers";

// «Что проверить»: a new draft shows up with its items; an item marked as
// checked turns «изменено после проверки» once the topic is edited; a remark stays.
test("a draft's item is checked, a remark saved, and an edit sends it back for a check", async ({
  page,
}) => {
  const title = `E2E review ${Date.now().toString(36)}`;
  await signIn(page);
  const errors = collectErrors(page);
  await page.goto("/admin/topics/new");
  const form = page.locator("main").filter({ visible: true });
  await form.locator("#title").fill(title);
  await form.locator("#question").fill("Проверка списка: что отмечается?");
  await form.getByRole("button", { name: "Сохранить" }).click();
  await page.waitForURL(/\/admin\/topics\/\d+/);
  const topicUrl = page.url();

  await page.goto("/admin/review");
  await page
    .locator("main")
    .filter({ visible: true })
    .getByRole("link", { name: title })
    .click();
  await page.waitForURL(/\/admin\/review\/\d+$/);
  const main = page.locator("main").filter({ visible: true });
  await expect(main.getByRole("heading", { name: title })).toBeVisible();
  // Opened by its address too: a wrong nesting shows only then.
  await page.reload();
  await page.waitForLoadState("networkidle");
  const question = main.locator("#item-1");
  await expect(
    question.getByRole("heading", { name: "1. Название и вопрос" }),
  ).toBeVisible();
  await expect(question.getByText("не проверено")).toBeVisible();
  // A bare draft is not ready: no texts, no circumstances, no sides; it cannot be published from here.
  await expect(main.getByText("не готово")).toBeVisible();
  await expect(main.getByText("Позиции хотя бы двух сторон")).toBeVisible();
  await expect(
    main.getByRole("button", { name: "Опубликовать — проверено автором" }),
  ).toBeDisabled();

  await question.getByRole("button", { name: "Проверено" }).click();
  await expect(question.getByText("Отмечено как проверенное.")).toBeVisible();
  await expect(question.getByText("проверено", { exact: true })).toBeVisible();
  await expect(
    question.getByRole("button", { name: "Снять отметку" }),
  ).toBeVisible();

  const texts = main.locator("#item-2");
  await texts.locator("textarea[name=note]").fill("Добавить второй источник.");
  await texts.getByRole("button", { name: "Сохранить замечание" }).click();
  await expect(texts.getByText("Замечание сохранено.")).toBeVisible();

  await page.goto(topicUrl);
  const edit = page.locator("main").filter({ visible: true });
  await edit
    .locator("#question")
    .fill("Проверка списка: что отмечается после правки?");
  await edit.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(edit.getByText("Сохранено.")).toBeVisible();

  await page.goto("/admin/review");
  const row = page
    .locator("main")
    .filter({ visible: true })
    .getByRole("row", { name: new RegExp(title) });
  await expect(row.getByText("изменено: 1")).toBeVisible();
  await expect(row.getByText("замечаний: 1")).toBeVisible();
  await row.getByRole("link", { name: title }).click();
  const again = page.locator("main").filter({ visible: true });
  await expect(
    again.locator("#item-1").getByText("изменено после проверки"),
  ).toBeVisible();
  await expect(again.locator("#item-2 textarea[name=note]")).toHaveValue(
    "Добавить второй источник.",
  );
  expect(errors).toEqual([]);
});

// «Опора»: a topic says what it stands on and who checked it. A draft built
// after the books are loaded (DRAFTS_AFTER_IMPORT), so a fresh database has it.
test("a topic shows what it stands on", async ({ page }) => {
  await signIn(page);
  const errors = collectErrors(page);
  await page.goto("/admin/topics");
  await page
    .getByRole("link", { name: "Райхана", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Открыть на сайте" }).click();
  await page.waitForURL(/\/topics\/rayhana\?drafts=1/);
  const support = page
    .locator("section", { has: page.locator("#support-title") })
    .filter({ visible: true });
  await expect(
    support.getByRole("heading", { name: "На чём держится тема" }),
  ).toBeVisible();
  await expect(support.getByText("Книг в ссылках")).toBeVisible();
  await expect(support.getByText("черновик, не проверено")).toBeVisible();
  await expect(support.getByText(/\d+ из \d+/)).toBeVisible();
  expect(errors).toEqual([]);
});

// Al-Bukhari's own words stand in the heading and the opening of a chapter.
test("a quotation of a chapter heading is found and opens the chapter", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/topics/new");
  const form = page.locator("main").filter({ visible: true });
  await form.locator("#title").fill(`Вымышленная тема: заголовок главы ${Date.now()}`);
  await form.locator("#question").fill("Вымышленный вопрос о «فجعل عدتها ثلاثة أشهر قبل البلوغ»?");
  await form.locator("#mainRefs").fill("Бухари 5133");
  await form.locator("#circumstances").fill("Заголовок: «باب إنكاح الرجل ولده الصغار». Не из книги: «باب ليس في الكتاب».");
  await form.getByRole("button", { name: "Сохранить" }).click();
  await page.waitForURL(/\/admin\/topics\/\d+/);
  await page.goto(page.url().replace("/topics/", "/review/"));
  const main = page.locator("main").filter({ visible: true });
  await expect(main.getByText("Все арабские цитаты найдены в книгах (2/3)")).toBeVisible();
  await main.locator("a[href*='/hadith/bukhari/5133?hl=']").last().click();
  await page.waitForURL(/\/hadith\/bukhari\/book\/67/);
  const heading = page.getByRole("heading", { level: 2, name: "باب إنكاح الرجل ولده الصغار" });
  // The link names the hadith, and the marked words stand above it: the page comes to the words.
  await expect(heading).toBeInViewport();
  await settled(page);
  await expect(heading).toBeInViewport({ ratio: 1 });
});
