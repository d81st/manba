import { paragraphs } from "./export.inline";
import type { Block, Inline } from "./export.types";

// A block as HTML that is well-formed XML too: the page for printing
// (print.html.ts) and the chapters of the e-book (epub.book.ts) share it.
// Headings, the contents and page breaks are the business of each of them.

export type BodyBlock = Extract<Block, { kind: "para" | "fragment" }>;

// Escaped, without the control characters XML does not allow.
export function htmlText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function classes(...names: (string | false | undefined)[]): string {
  const list = names.filter(Boolean).join(" ");
  return list && ` class="${list}"`;
}

// "%~%" separates the halves of a line of poetry in the OpenITI texts: a gap, as on the site.
const verseGaps = (text: string) => text.replace(/\s*%~%\s*/g, "\u2003\u2003");

function inline(piece: Inline): string {
  let html = htmlText(piece.text);
  if (piece.arabic) html = `<bdi class="ar" lang="ar" xml:lang="ar" dir="rtl">${html}</bdi>`;
  if (piece.bold) html = `<b>${html}</b>`;
  if (piece.italic) html = `<i>${html}</i>`;
  return html;
}

const SCRIPTS = {
  arabic: { name: "ar", rest: ' lang="ar" xml:lang="ar" dir="rtl"' },
  hebrew: { name: "he", rest: ' lang="he" xml:lang="he" dir="rtl"' },
  ltr: { name: "other", rest: ' dir="ltr"' },
} as const;

// "first" — a class of the first paragraph (a new page in print).
export function bodyHtml(block: BodyBlock, first?: string | false): string {
  if (block.kind === "para")
    return `<p${classes(first, block.small && "small", block.muted && "muted")}>${block.runs.map(inline).join("")}</p>`;
  const script = SCRIPTS[block.script ?? "arabic"];
  return [
    `<p${classes("ref", first)}>${htmlText(block.ref)}</p>`,
    ...paragraphs(verseGaps(block.text)).map(
      (text) => `<p${classes(block.muted && "muted", script.name)}${script.rest}>${htmlText(text)}</p>`,
    ),
    ...(block.translation?.split("\n") ?? []).map((text) => `<p class="muted">${htmlText(text)}</p>`),
  ].join("\n");
}
