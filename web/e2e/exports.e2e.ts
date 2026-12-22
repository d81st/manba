import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import pg from "pg";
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

// The same book for a phone or an e-reader: the archive opens, the contents
// are in it, drafts are not, and it needs a session.
test("the whole encyclopedia downloads as an e-book, without drafts", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/");
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "Энциклопедия целиком (EPUB)" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("manba-encyclopedia.epub");
  const path = await download.path();
  // "unzip -t" checks the sum of every file in the archive.
  expect(execFileSync("unzip", ["-t", path], { encoding: "utf8" })).toContain("No errors detected");
  const text = execFileSync("unzip", ["-p", path, "*.xhtml", "*.opf"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  expect(text).toContain("<dc:title>Манба: энциклопедия ислама по первоисточникам</dc:title>");
  expect(text).toContain('epub:type="toc"');
  expect(text).not.toContain("Райхана");

  expect((await page.request.get("/topics/rayhana/epub")).status()).toBe(404);
  expect((await request.get("/encyclopedia/epub", { maxRedirects: 0 })).status()).toBe(307);
});

// A ready PDF is given out piece by piece and only while everything it shows
// is published. The file here is fictional, in place of a printed one.
test("a ready PDF downloads whole, and disappears when a part of it is not published", async ({ page }) => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const name = "manba-encyclopedia.pdf";
  const content = Buffer.alloc(2_500_000, "%PDF fictional test file ");
  const put = (parts: string[]) =>
    client.query(
      `INSERT INTO files.pdf (name, parts, content, size, stamp) VALUES ($1, $2, $3, $4, 'e2e')
       ON CONFLICT (name) DO UPDATE SET parts = excluded.parts, content = excluded.content, size = excluded.size, stamp = 'e2e'`,
      [name, parts, content, content.length],
    );
  try {
    await put([]);
    await signIn(page);
    await page.goto("/");
    const downloading = page.waitForEvent("download");
    await page.getByRole("link", { name: /Энциклопедия целиком \(PDF\) · 2,4 МБ/ }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(name);
    expect(readFileSync(await download.path()).equals(content)).toBe(true);

    await put(["topic:rayhana"]); // a draft
    expect((await page.request.get("/encyclopedia/pdf")).status()).toBe(404);
    await page.goto("/topics");
    await expect(page.getByRole("link", { name: "Энциклопедия целиком (Word)" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Энциклопедия целиком \(PDF\)/ })).toHaveCount(0);
  } finally {
    await client.query("DELETE FROM files.pdf WHERE name = $1", [name]);
    await client.end();
  }
});
