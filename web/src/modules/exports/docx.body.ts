import { paragraphs } from "./export.inline";
import type { Block, Inline } from "./export.types";

// The body of a Word file (word/document.xml) as text, written block by
// block. The docx library keeps an object for every element of the file, and
// the whole encyclopedia then needs more memory than the server has; so it
// makes only the rest of the file (server/docx.render.ts). Fonts, sizes and
// headings are in the styles; a run carries only what differs from them.

// Sizes in half points; Arabic (complex script) is set a little larger.
const SMALL = 20;
const REF = 18;
const BODY = 24;
const FRAGMENT = 32;
export const MUTED = "666666";
const CONTENTS_LEVELS = 2;

// Text for XML: escaped, without the control characters XML does not allow.
export function xmlText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// "%~%" separates the halves of a line of poetry in the OpenITI texts: a gap, as on the site.
const verseGaps = (text: string) => text.replace(/\s*%~%\s*/g, "\u2003\u2003");

function run(piece: Inline, size = BODY, muted = false, hebrew = false): string {
  const complex = piece.arabic && size !== FRAGMENT ? size + 4 : size;
  const props = [
    // The Arabic font of the styles has no Hebrew letters.
    hebrew ? '<w:rFonts w:cs="Times New Roman"/>' : "",
    piece.bold ? "<w:b/><w:bCs/>" : "",
    piece.italic ? "<w:i/><w:iCs/>" : "",
    muted ? `<w:color w:val="${MUTED}"/>` : "",
    size !== BODY ? `<w:sz w:val="${size}"/>` : "",
    complex !== BODY ? `<w:szCs w:val="${complex}"/>` : "",
    piece.arabic ? "<w:rtl/>" : "",
  ].join("");
  return `<w:r>${props && `<w:rPr>${props}</w:rPr>`}<w:t xml:space="preserve">${xmlText(piece.text)}</w:t></w:r>`;
}

const p = (props: string, content: string) => `<w:p><w:pPr>${props}</w:pPr>${content}</w:p>`;
const spacing = (before: number, after: number) => `<w:spacing w:before="${before}" w:after="${after}"/>`;

type Entry = { id: string; level: number; text: string };

// The contents: Word's own field, already filled in with a link to every
// heading, so it opens without a question and works in any program. The page
// numbers appear after «Update table» in Word.
function contents(title: string, entries: Entry[]): string[] {
  const field = (type: string) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  return [
    p(spacing(240, 120), run({ text: title, bold: true }, 32)),
    ...entries.map((entry, i) =>
      p(
        `<w:pStyle w:val="TOC${entry.level}"/>`,
        (i === 0
          ? `${field("begin")}<w:r><w:instrText xml:space="preserve"> TOC \\o "1-${CONTENTS_LEVELS}" \\h </w:instrText></w:r>${field("separate")}`
          : "") +
          `<w:hyperlink w:anchor="${entry.id}" w:history="1">${run({ text: entry.text, bold: entry.level === 1 })}</w:hyperlink>` +
          (i === entries.length - 1 ? field("end") : ""),
      ),
    ),
  ];
}

export function docxBody(blocks: Block[]): string {
  const entries: Entry[] = [];
  for (const block of blocks)
    if (block.kind === "heading" && block.level <= CONTENTS_LEVELS)
      entries.push({ id: `_Toc${entries.length + 1}`, level: block.level, text: block.text });

  const out: string[] = [];
  let heading = 0;
  let newPage = false; // the next paragraph starts a page
  for (const block of blocks) {
    const start = newPage ? "<w:pageBreakBefore/>" : "";
    newPage = false;
    switch (block.kind) {
      case "title":
        out.push(p(`<w:pStyle w:val="Title"/>${start}${spacing(0, 160)}`, run({ text: block.text }, 40)));
        break;
      case "contents":
        out.push(...contents(block.title, entries));
        break;
      case "heading": {
        const text = `<w:r><w:t xml:space="preserve">${xmlText(block.text)}</w:t></w:r>`;
        const marked = block.level <= CONTENTS_LEVELS;
        if (marked) heading += 1;
        out.push(
          p(
            `<w:pStyle w:val="Heading${block.level}"/>${start}`,
            marked ? `<w:bookmarkStart w:id="${heading}" w:name="_Toc${heading}"/>${text}<w:bookmarkEnd w:id="${heading}"/>` : text,
          ),
        );
        break;
      }
      case "para":
        out.push(p(start + spacing(0, 120), block.runs.map((piece) => run(piece, block.small ? SMALL : BODY, block.muted)).join("")));
        break;
      case "fragment":
        // The address above, the Arabic text right to left under it.
        out.push(p(`<w:keepNext/>${start}${spacing(120, 0)}`, run({ text: block.ref }, REF, true)));
        for (const text of paragraphs(verseGaps(block.text))) {
          if (block.script === "ltr") {
            out.push(p(spacing(0, 120), run({ text }, 28, block.muted)));
            continue;
          }
          out.push(
            p('<w:bidi/><w:spacing w:before="0" w:after="120" w:line="360" w:lineRule="auto"/>', run({ text, arabic: true }, FRAGMENT, block.muted, block.script === "hebrew")),
          );
        }
        for (const text of block.translation?.split("\n") ?? []) out.push(p(spacing(0, 120), run({ text }, BODY, true)));
        break;
      case "pageBreak":
        newPage = true;
    }
  }
  return out.join("");
}
