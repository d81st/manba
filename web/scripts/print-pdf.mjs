// Prints the PDF files of the site: every published topic and the whole
// encyclopedia (docs/PLAN.md, 21.12.2026). GitHub Actions starts the built
// site beside it and gives its address in PRINT_URL; Render's small server
// never prints. The pages come from /topics/<slug>/print and
// /encyclopedia/print; the browser's own engine shapes the Arabic.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import pg from "pg";

const URL_ = process.env.PRINT_URL ?? "http://localhost:3210";
const OUT = process.env.PRINT_OUT; // a folder to leave the files in, for a look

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
  return [...faces, face("Print Arabic", "@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2")].join("\n");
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

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query("SELECT slug FROM public.topics WHERE status = 'published' ORDER BY slug");
const files = [
  ...rows.map(({ slug }) => ({ name: `manba-${slug}.pdf`, path: `/topics/${slug}/print` })),
  { name: "manba-encyclopedia.pdf", path: "/encyclopedia/print" },
];

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });
const page = await browser.newPage();
await signIn(page);
const fonts = fontStyle();
let total = 0;
for (const { name, path } of files) {
  const start = Date.now();
  const response = await page.request.get(URL_ + path, { timeout: 300_000 });
  if (!response.ok()) throw new Error(`${path}: HTTP ${response.status()}`);
  const html = await response.text();
  const pdf = await print(page, html, fonts);
  total += pdf.length;
  console.log(`${name}: ${(pdf.length / 1024).toFixed(0)} KB, ${Date.now() - start} ms`);
  if (OUT) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/${name}`, pdf);
  }
}
console.log(`${files.length} files, ${(total / 1048576).toFixed(1)} MB`);
await browser.close();
await client.end();
