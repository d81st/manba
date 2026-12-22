import "server-only";
import { AlignmentType, Document, Footer, Header, Packer, PageNumber, Paragraph, TextRun } from "docx";
import { docxBody, MUTED } from "../docx.body";
import type { Block, DocumentMeta } from "../export.types";
import { readZipText } from "./zip.read";

// Fonts the reader's Word most likely has; Word falls back on its own when not.
const FONT = { ascii: "Times New Roman", hAnsi: "Times New Roman", cs: "Traditional Arabic" };
const BODY_FILE = "word/document.xml";
const PLACE = "manba-body";

const heading = (size: number, look: { bold?: boolean; italics?: boolean }) => ({
  run: { font: FONT, size, color: "000000", ...look },
  paragraph: { keepNext: true, spacing: { before: 240, after: 60 } },
});

// The file without its body: styles, the header, the footer, the page; one
// paragraph marks where the body goes.
function shell(meta: DocumentMeta, labels: { page: string; draftMark: string }): Document {
  const headerText = meta.draft ? `${labels.draftMark} · ${meta.title}` : meta.title;
  const line = (child: TextRun) => new Paragraph({ alignment: AlignmentType.CENTER, children: [child] });
  return new Document({
    title: meta.title,
    creator: "Manba",
    styles: {
      default: {
        document: { run: { font: FONT, size: 24 } },
        heading1: heading(32, { bold: true }),
        heading2: heading(28, { bold: true }),
        heading3: heading(24, { bold: true }),
        heading4: heading(24, { bold: true }),
        heading5: heading(24, { italics: true }),
      },
    },
    sections: [
      {
        headers: {
          default: new Header({ children: [line(new TextRun({ text: headerText, size: 16, color: meta.draft ? "B00020" : MUTED }))] }),
        },
        footers: {
          default: new Footer({
            children: [line(new TextRun({ children: [`${labels.page} `, PageNumber.CURRENT], size: 16, color: MUTED }))],
          }),
        },
        children: [new Paragraph(PLACE)],
      },
    ],
  });
}

// The blocks as a Word file. Every page names the document (and a draft says
// so on every page) and carries its number.
export async function renderDocx(blocks: Block[], meta: DocumentMeta, labels: { page: string; draftMark: string }): Promise<Buffer> {
  // The shell is packed once to read its page settings and the references to
  // the header and the footer, and again with the body in its place.
  const xml = readZipText(await Packer.toBuffer(shell(meta, labels)), BODY_FILE);
  const [before, after, ...rest] = xml.split(/<w:p>(?:(?!<\/w:p>).)*manba-body(?:(?!<\/w:p>).)*<\/w:p>/);
  if (after === undefined || rest.length) throw new Error("The Word shell has no single place for the body");
  return Packer.toBuffer(shell(meta, labels), undefined, [{ path: BODY_FILE, data: before + docxBody(blocks) + after }]);
}
