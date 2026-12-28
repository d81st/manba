import { expect, test, type Page } from "@playwright/test";
import { collectErrors, signIn } from "./helpers";

// All texts written here are invented.
const shown = (page: Page) => page.locator("main").filter({ visible: true });
const saveBar = (page: Page) => shown(page).getByRole("button", { name: "Сохранить" }).filter({ visible: true }).first();

// Opened and alive: what is typed before the scripts start does not reach the form.
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function newTopic(page: Page, name: string) {
  await open(page, "/admin/topics/new");
  await page.fill("#title", `${name} ${Date.now()}`); // a new address on every run
  await page.fill("#question", "Вымышленный вопрос");
  await saveBar(page).click();
  await page.waitForURL(/\/admin\/topics\/\d+\?saved=1/);
  return new URL(page.url()).pathname;
}

test("an unsaved edit waits in the browser and is offered back", async ({ page }) => {
  await signIn(page);
  const path = await newTopic(page, "Вымышленная тема: черновик правки");
  await page.goto("/admin/topics/new");
  await expect(page.locator("[data-draft]")).toHaveCount(0); // the created topic is not offered again
  await open(page, path);
  await page.fill("#question", "Правка, которую не сохранили");
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.locator("#question")).toHaveValue("Вымышленный вопрос");
  await page.locator("[data-draft]").getByRole("button", { name: "Вернуть правку" }).click();
  await expect(page.locator("#question")).toHaveValue("Правка, которую не сохранили");
  await saveBar(page).click();
  await expect(page.getByRole("status").filter({ hasText: "Сохранено" })).toBeVisible();
  await page.reload();
  await expect(page.locator("#question")).toHaveValue("Правка, которую не сохранили");
  await page.waitForTimeout(300);
  await expect(page.locator("[data-draft]")).toHaveCount(0);
});

test("the second of two editors does not erase the first in silence", async ({ page, context }) => {
  await signIn(page);
  const path = await newTopic(page, "Вымышленная тема: двое правят");
  const other = await context.newPage();
  const errors = collectErrors(other);
  await open(page, path);
  await open(other, path);
  await page.fill("#question", "Правка первого");
  await saveBar(page).click();
  await expect(page.getByRole("status").filter({ hasText: "Сохранено" })).toBeVisible();
  // The same person goes on: his own save is no conflict for him.
  await page.fill("#question", "Правка первого, ещё раз");
  await saveBar(page).click();
  await expect(page.locator("[data-conflict]")).toHaveCount(0);

  await other.fill("#question", "Правка второго");
  await saveBar(other).click();
  await expect(other.locator("[data-conflict]")).toContainText("e2e-admin");
  await expect(other.locator("#question")).toHaveValue("Правка второго");
  await page.reload();
  await expect(page.locator("#question")).toHaveValue("Правка первого, ещё раз");
  // Having seen it, the second may decide to put his own instead.
  await other.getByRole("button", { name: "Сохранить моё вместо неё" }).click();
  await expect(other.getByRole("status").filter({ hasText: "Сохранено" })).toBeVisible();
  await page.reload();
  await expect(page.locator("#question")).toHaveValue("Правка второго");
  expect(errors).toEqual([]);
});

test("a plain form of the panel: a refused text is not lost either", async ({ page, context }) => {
  await signIn(page);
  await open(page, "/admin/claims");
  const other = await context.newPage();
  await open(other, "/admin/claims");
  const unfold = async (p: Page) => {
    const form = p.locator("main li form").filter({ has: p.locator("textarea[name=note]") }).first();
    await p.locator("main li details").first().evaluate((el: HTMLDetailsElement) => (el.open = true));
    return form;
  };
  const first = await unfold(page);
  const was = await first.locator("textarea[name=note]").inputValue();
  await first.locator("textarea[name=note]").fill(`${was} Вымышленная правка первого.`);
  await first.getByRole("button", { name: "Сохранить" }).click();
  await page.waitForURL(/saved=1/);
  await page.waitForTimeout(300);
  await expect(page.locator("[data-draft]")).toHaveCount(0);

  const second = await unfold(other);
  await second.locator("textarea[name=note]").fill(`${was} Вымышленная правка второго.`);
  await second.getByRole("button", { name: "Сохранить" }).click();
  await other.waitForURL(/error=conflict/);
  await expect(second.locator("textarea[name=note]")).toHaveValue(`${was} Вымышленная правка первого.`);
  await other.locator("[data-draft]").getByRole("button", { name: "Вернуть правку" }).click();
  await expect(second.locator("textarea[name=note]")).toHaveValue(`${was} Вымышленная правка второго.`);
  // Put the text back as it was.
  await second.locator("textarea[name=note]").fill(was);
  await second.getByRole("button", { name: "Сохранить" }).click();
  await other.waitForURL(/saved=1/);
});

test("a remark of a check is not erased by another one", async ({ page, context }) => {
  await signIn(page);
  const path = (await newTopic(page, "Вымышленная тема: два замечания")).replace("/topics/", "/review/");
  const other = await context.newPage();
  await open(page, path);
  await open(other, path);
  const note = (p: Page) => p.locator("textarea[name=note]").filter({ visible: true }).first();
  const keep = (p: Page) => p.getByRole("button", { name: "Сохранить замечание" }).filter({ visible: true }).first();
  await note(page).fill("Замечание первого");
  await keep(page).click();
  await expect(page.getByText("Замечание сохранено.").filter({ visible: true })).toBeVisible();
  await note(other).fill("Замечание второго");
  await keep(other).click();
  await expect(other.locator("[data-conflict]")).toBeVisible();
  await expect(note(other)).toHaveValue("Замечание второго");
  await page.reload();
  await expect(note(page)).toHaveValue("Замечание первого");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

  test("back closes a window and stays on the page", async ({ page }) => {
    await signIn(page);
    await page.goto("/topics");
    await open(page, "/quran/112");
    const menu = page.getByRole("button", { name: "Меню", exact: true }).filter({ visible: true });
    const panel = page.getByRole("dialog", { name: "Разделы сайта" });
    await menu.click();
    await expect(panel).toBeVisible();
    await page.goBack();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/\/quran\/112$/);

    // A link of the menu, then one step back: the page it was opened on.
    await menu.click();
    await panel.getByRole("link", { name: "Словарь терминов", exact: true }).click();
    await page.waitForURL(/\/glossary$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/quran\/112$/);

    // The window of a report: back closes it, what was typed is kept.
    const report = page.getByRole("dialog", { name: "Сообщить об ошибке" });
    await page.getByRole("button", { name: "Сообщить об ошибке" }).filter({ visible: true }).click();
    await report.locator("textarea").fill("Вымышленное сообщение");
    await page.goBack();
    await expect(report).toBeHidden();
    await expect(page).toHaveURL(/\/quran\/112$/);
    await page.getByRole("button", { name: "Сообщить об ошибке" }).filter({ visible: true }).click();
    await expect(report.locator("textarea")).toHaveValue("Вымышленное сообщение");
    await report.getByRole("button", { name: "Закрыть" }).click();
    await expect(report).toBeHidden();
    // Closed by its button: no extra step is left behind.
    await page.goBack();
    await expect(page).toHaveURL(/\/topics$/);
  });

  test("the keyboard does not cover the save button", async ({ page }) => {
    // A headless browser has no keyboard: the visible part of the screen is made smaller by hand.
    await page.addInitScript(() => {
      const view = window.visualViewport!;
      const real = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height")!.get!;
      Object.defineProperty(view, "height", { get: () => real.call(view) - (Number(sessionStorage.getItem("keyboard")) || 0) });
    });
    await signIn(page);
    await page.goto("/admin/topics/new");
    const bar = saveBar(page);
    const keyboard = (height: number) =>
      page.evaluate((h) => {
        sessionStorage.setItem("keyboard", String(h));
        window.visualViewport!.dispatchEvent(new Event("resize"));
      }, height);
    const bottom = async () => Math.round((await bar.boundingBox())!.y + (await bar.boundingBox())!.height);
    const before = await bottom();
    expect(before).toBeGreaterThan(780 - 340);
    await keyboard(340);
    await expect.poll(bottom).toBeLessThan(780 - 340);
    await expect(page.getByRole("button", { name: "Сообщить об ошибке" })).toBeHidden();
    await keyboard(0);
    await expect.poll(bottom).toBe(before);
  });
});

// What the translator of a browser does to a page: every piece of text is
// taken out and an element with other words is put in its place.
async function translatePage(page: Page) {
  await page.evaluate(() => {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      const parent = node.parentElement;
      if (!node.data.trim() || !parent || parent.closest("script,style,textarea,[translate=no]")) continue;
      texts.push(node);
    }
    for (const node of texts) {
      const font = document.createElement("font");
      font.append(Object.assign(document.createElement("font"), { textContent: `·${node.data}` }));
      node.replaceWith(font);
    }
  });
}

test("the translator of a browser does not bring the page down", async ({ page }) => {
  const errors = collectErrors(page);
  await signIn(page);
  await open(page, "/quran/112");
  await expect(page.locator("p.quran").filter({ visible: true }).first()).toHaveAttribute("translate", "no");
  await translatePage(page);
  // The very calls that threw: React removes a text it has put on the page, or
  // puts something before it, when the translator has already taken it away.
  const left = await page.evaluate(() => {
    const box = document.createElement("p");
    const [first, second] = [document.createTextNode("раз"), document.createTextNode("два")];
    box.append(first, second);
    const wrap = document.createElement("font");
    first.replaceWith(wrap);
    wrap.append(first); // moved inside
    second.replaceWith(document.createElement("font")); // gone
    box.removeChild(first);
    box.removeChild(second);
    box.insertBefore(document.createElement("b"), second);
    return box.innerHTML;
  });
  expect(left).toBe("<font></font><b></b>");
  // Things that take text away and put it back.
  const filter = page.getByLabel("Найти раздел").filter({ visible: true });
  await filter.fill("слов");
  await filter.fill("нет такого раздела");
  await filter.fill("");
  await page.getByLabel("Аят").filter({ visible: true }).fill("99");
  await page.getByLabel("Аят").filter({ visible: true }).press("Enter");
  await page.getByLabel("Аят").filter({ visible: true }).fill("2");
  await open(page, "/admin/topics/new");
  await translatePage(page);
  await page.fill("#question", "Вымышленный вопрос");
  await shown(page).locator("button[type=submit]").first().click();
  await expect(shown(page).locator('[role=alert]').first()).toBeVisible();
  await translatePage(page);
  await page.fill("#title", `Вымышленная тема: переводчик ${Date.now()}`);
  await shown(page).locator("button[type=submit]").first().click();
  await page.waitForURL(/\/admin\/topics\/\d+\?saved=1/);
  await expect(page.getByRole("heading", { name: "Страница сейчас не открывается" })).toHaveCount(0);
  expect(errors.filter((e) => /removeChild|insertBefore|NotFoundError/.test(e))).toEqual([]);
});
