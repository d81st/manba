import type { Block, DocumentMeta } from "./export.types";
import { bodyHtml, classes, htmlText } from "./html.blocks";

// The blocks as one self-contained page for printing: Chromium turns it into
// a PDF (scripts/print-pdf.mjs, run by GitHub Actions). Its headings become
// the bookmarks of the PDF. The fonts are added by the script.

const CONTENTS_LEVELS = 2;

const STYLE = `
@page { size: A4; }
html { font: 11pt/1.45 "Print Latin", "Print Hebrew", "Times New Roman", serif; color: #000; }
body { margin: 0; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.1em 0 .4em; break-after: avoid; }
.title { font-size: 22pt; margin-top: 0; }
h2 { font-size: 17pt; } h3 { font-size: 14pt; } h4 { font-size: 12pt; } h5 { font-size: 11pt; }
h6 { font-size: 11pt; font-weight: 400; font-style: italic; }
p { margin: 0 0 .55em; overflow-wrap: anywhere; orphans: 2; widows: 2; }
.small { font-size: 9pt; } .muted { color: #555; }
.ref { font-size: 8.5pt; color: #555; margin: .6em 0 .1em; break-after: avoid; }
bdi.ar, .ar { font-family: "Print Arabic", "Amiri", "Noto Naskh Arabic", serif; font-size: 1.12em; }
p.ar { font-size: 14.5pt; line-height: 2; }
p.he { font-family: "Print Hebrew", serif; font-size: 14pt; line-height: 1.7; }
p.other { font-size: 12.5pt; }
.page { break-before: page; }
nav a { color: inherit; text-decoration: none; display: block; padding: .12em 0; }
nav .l1 { font-weight: 700; margin-top: .5em; } nav .l2 { padding-inline-start: 1.4em; }
`;

export function printHtml(blocks: Block[], meta: DocumentMeta, locale: string): string {
  const entries = blocks.flatMap((b) => (b.kind === "heading" && b.level <= CONTENTS_LEVELS ? [b] : []));
  const out: string[] = [];
  let heading = 0;
  let newPage = false; // the next block starts a page
  for (const block of blocks) {
    const page = newPage && "page";
    newPage = false;
    switch (block.kind) {
      case "title":
        out.push(`<h1 class="title">${htmlText(block.text)}</h1>`);
        break;
      case "contents":
        out.push(
          `<nav><p><b>${htmlText(block.title)}</b></p>${entries
            .map((e, i) => `<a class="l${e.level}" href="#h${i + 1}">${htmlText(e.text)}</a>`)
            .join("")}</nav>`,
        );
        break;
      case "heading": {
        const id = block.level <= CONTENTS_LEVELS ? ` id="h${(heading += 1)}"` : "";
        const tag = `h${block.level + 1}`;
        out.push(`<${tag}${id}${classes(page)}>${htmlText(block.text)}</${tag}>`);
        break;
      }
      case "para":
      case "fragment":
        out.push(bodyHtml(block, page));
        break;
      case "pageBreak":
        newPage = true;
    }
  }
  return `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="built" content="${htmlText(meta.builtAt)}"><title>${htmlText(meta.title)}</title><style>${STYLE}</style></head>
<body>${out.join("\n")}</body></html>`;
}
