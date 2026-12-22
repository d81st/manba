import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

// The text of a Word file (word/document.xml inside the zip).
function documentXml(path: string) {
  return execFileSync("unzip", ["-p", path, "word/document.xml"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

// «Скачать Word»: an administrator downloads a draft for the specialist from
// the page of the topic; the file is a draft on every page and carries the
// texts and the licenses. Without ?drafts=1 a draft is not given out.
test("a draft downloads as a Word file for the specialist, and stays closed without the flag", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/admin/topics");
  await page.getByRole("link", { name: "Райхана", exact: true }).first().click();
  await page.waitForURL(/\/admin\/topics\/\d+$/);

  const downloading = page.waitForEvent("download");
  await page.locator("main").filter({ visible: true }).getByRole("link", { name: "Word для специалиста" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("manba-rayhana.docx");
  const xml = documentXml(await download.path());
  expect(xml).toContain("Райхана");
  expect(xml).toContain("ЧЕРНОВИК — не опубликовано, не проверено");
  expect(xml).toContain("Позиции");
  expect(xml).toContain("Источники и лицензии");
  expect(xml).toContain("<w:rtl/>");

  // The same address without the flag gives only published topics.
  const closed = await page.request.get("/topics/rayhana/word");
  expect(closed.status()).toBe(404);
  // Without a session there is no file at all: the login page instead.
  const anonymous = await request.get("/topics/rayhana/word?drafts=1", { maxRedirects: 0 });
  expect(anonymous.status()).toBe(307);
});

// «Энциклопедия целиком» from the home page: one Word file of what is
// published. Drafts never get into it, and it needs a session.
test("the whole encyclopedia downloads as one Word file, without drafts", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/");
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "Энциклопедия целиком (Word)" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("manba-encyclopedia.docx");
  const xml = documentXml(await download.path());
  expect(xml).toContain("Манба: энциклопедия ислама по первоисточникам");
  expect(xml).toContain("Содержание");
  expect(xml).not.toContain("Райхана");
  expect(xml).not.toContain("manba-body");

  // The page the PDF is printed from: the same book, without drafts either.
  const print = await page.request.get("/encyclopedia/print");
  expect(print.status()).toBe(200);
  expect(await print.text()).not.toContain("Райхана");
  expect((await page.request.get("/topics/rayhana/print")).status()).toBe(404);

  for (const path of ["/encyclopedia/word", "/encyclopedia/print"])
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(307);
});
