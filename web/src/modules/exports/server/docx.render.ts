import "server-only";
import {
  AlignmentType,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  TextRun,
  type IRunOptions,
} from "docx";
import type { Block, DocumentMeta, Inline } from "../export.types";

// Fonts the reader's Word most likely has; Word falls back on its own when not.
const LATIN = "Times New Roman";
const ARABIC = "Traditional Arabic";
const MUTED = "666666";
const HEADINGS = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 } as const;

// Sizes in half points: body 12 pt, Arabic of a fragment 16 pt.
function run(piece: Inline, size: number, color?: string): TextRun {
  const options: IRunOptions = {
    text: piece.text,
    bold: piece.bold,
    italics: piece.italic,
    color,
    size,
    font: { ascii: LATIN, hAnsi: LATIN, cs: ARABIC },
    ...(piece.arabic ? { rightToLeft: true, sizeComplexScript: size + 4 } : {}),
  };
  return new TextRun(options);
}

function paragraph(block: Block): Paragraph[] {
  switch (block.kind) {
    case "title":
      return [new Paragraph({ heading: HeadingLevel.TITLE, children: [run({ text: block.text }, 40)] })];
    case "heading":
      return [new Paragraph({ heading: HEADINGS[block.level], spacing: { before: 240 }, children: [run({ text: block.text, bold: true }, [32, 28, 24][block.level - 1])] })];
    case "para": {
      const size = block.small ? 20 : 24;
      return [
        new Paragraph({
          spacing: { after: 120 },
          children: block.runs.map((piece) => run(piece, size, block.muted ? MUTED : undefined)),
        }),
      ];
    }
    case "fragment":
      // The address above, the Arabic text right to left under it.
      return [
        new Paragraph({ keepNext: true, spacing: { before: 120 }, children: [run({ text: block.ref }, 18, MUTED)] }),
        new Paragraph({
          bidirectional: true,
          alignment: AlignmentType.START,
          spacing: { after: 120, line: 360 },
          children: [run({ text: block.text, arabic: true }, 28, block.muted ? MUTED : undefined)],
        }),
      ];
    case "pageBreak":
      return [new Paragraph({ children: [new PageBreak()] })];
  }
}

// The blocks as a Word file. Every page names the document (and a draft says
// so on every page) and carries its number.
export async function renderDocx(blocks: Block[], meta: DocumentMeta, labels: { page: string; draftMark: string }): Promise<Buffer> {
  const headerText = meta.draft ? `${labels.draftMark} · ${meta.title}` : meta.title;
  const doc = new Document({
    title: meta.title,
    creator: "Manba",
    styles: { default: { document: { run: { font: { ascii: LATIN, hAnsi: LATIN, cs: ARABIC }, size: 24 } } } },
    sections: [
      {
        headers: {
          default: new Header({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run({ text: headerText }, 16, meta.draft ? "B00020" : MUTED)] })],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ children: [`${labels.page} `, PageNumber.CURRENT], size: 16, color: MUTED })],
              }),
            ],
          }),
        },
        children: blocks.flatMap(paragraph),
      },
    ],
  });
  return Packer.toBuffer(doc);
}
