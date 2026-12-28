// Prints the PDF files of the site: every published topic and the whole
// encyclopedia (docs/PLAN.md, 21.12.2026). GitHub Actions starts the built
// site beside it and gives its address in PRINT_URL; Render's small server
// never prints. The files go into the table files.pdf (migration 115); one
// whose page has not changed is left as it is. The pages come from /topics/<slug>/print and
// /encyclopedia/print; the browser's own engine shapes the Arabic.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import pg from "pg";

const URL_ = process.env.PRINT_URL ?? "http://localhost:3210";
const OUT = process.env.PRINT_OUT; // a folder to leave copies in, for a look
// Raise it when this script changes the look of the files: all are printed again.
const LOOK = 2;

// Fonts of the packages the site already uses, written into the page: the
// file must not depend on what the machine has.
const file = (path) => readFileSync(new URL(`../node_modules/${path}`, import.meta.url));
const face = (family, path, extra = "") =>
  `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${file(path).toString("base64")}) format("woff2");${extra}}`;

function fontStyle() {
  const inter = "@fontsource-variable/inter";
  // The package's own style sheets say which letters each file has.
  const faces = ["wght.css", "wght-italic.css"].flatMap((sheet) =>
    [...file(`${inter}/${sheet}`).toString("utf8").matchAll(/@font-face\s*{([^}]*)}/g)].map(([, body]) => {
      const path = body.match(/url\(\.\/(files\/[^)]+)\)/)[1];
      const range = body.match(/unicode-range:[^;}]+/)?.[0] ?? "";
      const style = body.includes("italic") ? "italic" : "normal";
      return face("Print Latin", `${inter}/${path}`, `font-weight:100 900;font-style:${style};${range}`);
    }),
  );
  // Without its lonely "(": the reason is in the style sheet of the site.
  const arabic = readFileSync(new URL("../src/shared/ui/amiri-quran.css", import.meta.url), "utf8").match(/unicode-range:[^;}]+/)[0];
  return [...faces, face("Print Arabic", "@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2", arabic)].join("\n");
}

const bar = (content) =>
  `<div style="width:100%;font:7px 'Print Latin',sans-serif;color:#666;text-align:center">${content}</div>`;

async function signIn(page) {
  await page.goto(`${URL_}/login`);
  await page.fill("input[name=login]", process.env.SITE_LOGIN);
  await page.fill("input[name=password]", process.env.SITE_PASSWORD);
  await page.locator("form:has(input[name=password]) button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function print(page, html, fonts) {
  await page.setContent(html.replace("</head>", `<style>${fonts}</style></head>`), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page.pdf({
    format: "A4",
    margin: { top: "18mm", bottom: "18mm", left: "18mm", right: "18mm" },
    displayHeaderFooter: true,
    headerTemplate: bar('<span class="title"></span>'),
    footerTemplate: bar('<span class="pageNumber"></span> / <span class="totalPages"></span>'),
    outline: true,
    tagged: true,
    timeout: 300_000,
  });
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
const { rows: ready } = await client.query("SELECT to_regclass('files.pdf') IS NOT NULL AS ok");
if (!ready[0].ok) throw new Error("No table files.pdf yet: the site has not applied migration 115");

// Everything the whole encyclopedia shows, by the names of pdf.store.ts.
const { rows: published } = await client.query(`
  SELECT 'topic:' || slug AS part FROM public.topics WHERE status = 'published'
  UNION ALL SELECT 'term:' || slug FROM public.terms WHERE status = 'published'
  UNION ALL SELECT 'parallel:' || slug FROM public.parallels WHERE status = 'published'
  UNION ALL SELECT 'sira:' || slug FROM public.sira_events WHERE status = 'published'
  UNION ALL SELECT 'person:' || slug FROM public.sira_people WHERE status = 'published'
  UNION ALL SELECT 'history:' || slug FROM public.history_events WHERE status = 'published'
  ORDER BY part`);
const parts = published.map((row) => row.part);
const slugs = parts.filter((part) => part.startsWith("topic:")).map((part) => part.slice("topic:".length));
const files = slugs.map((slug) => ({ name: `manba-${slug}.pdf`, path: `/topics/${slug}/print`, parts: [`topic:${slug}`] }));
if (parts.length) files.push({ name: "manba-encyclopedia.pdf", path: "/encyclopedia/print", parts });

const { rows: stored } = await client.query("SELECT name, stamp FROM files.pdf");
const stamps = new Map(stored.map((row) => [row.name, row.stamp]));

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });
const page = await browser.newPage();
await signIn(page);
const fonts = fontStyle();
let printed = 0;
let bytes = 0;
for (const { name, path, parts: shown } of files) {
  const start = Date.now();
  const response = await page.request.get(URL_ + path, { timeout: 300_000 });
  if (!response.ok()) throw new Error(`${path}: HTTP ${response.status()}`);
  const html = await response.text();
  // The day of the build stands in the text; it alone does not make a new file.
  const built = html.match(/<meta name="built" content="([^"]+)">/)[1];
  const stamp = createHash("sha256").update(`${LOOK}\n${html.replaceAll(built, "")}`).digest("hex");
  if (stamps.get(name) === stamp) {
    await client.query("UPDATE files.pdf SET parts = $2 WHERE name = $1 AND parts <> $2", [name, shown]);
    continue;
  }
  const pdf = await print(page, html, fonts);
  await client.query(
    `INSERT INTO files.pdf (name, parts, content, size, stamp) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (name) DO UPDATE SET parts = excluded.parts, content = excluded.content, size = excluded.size,
       stamp = excluded.stamp, built_at = now()`,
    [name, shown, pdf, pdf.length, stamp],
  );
  printed += 1;
  bytes += pdf.length;
  console.log(`${name}: ${(pdf.length / 1024).toFixed(0)} KB, ${Date.now() - start} ms`);
  if (OUT) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/${name}`, pdf);
  }
}
// Files of topics no longer published: they can be printed again at any time.
const { rowCount: removed } = await client.query("DELETE FROM files.pdf WHERE name <> ALL ($1::text[])", [files.map((f) => f.name)]);
console.log(`${files.length} files: ${printed} printed (${(bytes / 1048576).toFixed(1)} MB), ${files.length - printed} unchanged, ${removed} removed`);
await browser.close();
await client.end();
