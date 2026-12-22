// Server side of the exports module: files to download built from the data
// of the site. Import from "@/modules/exports/server".
import "server-only";
import { activeLocale, messagesFor } from "@/shared/i18n";
import { getPublishedTopic } from "@/modules/topics/server";
import type { Block, CitedWork, DocumentMeta } from "../export.types";
import { encyclopediaBlocks } from "../encyclopedia.blocks";
import { worksOfDates, worksOfParallel, worksOfTerm, worksOfTopic } from "../export.works";
import { printHtml } from "../print.html";
import { topicBlocks } from "../topic.blocks";
import { renderDocx } from "./docx.render";
import { getEncyclopedia } from "./encyclopedia.data";
import { citedWorks } from "./export.queries";

export { getPdfInfo, pdfResponse } from "./pdf.store";

export { ENCYCLOPEDIA_PDF, topicPdfName } from "../pdf.names";
export { WholePdfLink } from "./whole-pdf";

export type ExportFile = { name: string; type: string; body: Buffer };

// The answer that saves the file. A Latin name: browsers differ on non-Latin
// file names, and the slug is readable.
export function fileResponse(file: ExportFile): Response {
  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type Messages = ReturnType<typeof messagesFor>;
// What one file is made of; the renderers below turn it into Word or a page for printing.
type Drawing = {
  name: string; // without the extension
  title: string;
  draft: boolean;
  works: string[];
  blocks: (meta: DocumentMeta, works: CitedWork[], m: Messages) => Block[];
};

async function drawn({ title, draft, works, blocks }: Drawing) {
  const locale = activeLocale();
  const m = messagesFor(locale);
  const builtAt = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date());
  const meta = { title, draft, builtAt };
  return { locale, m, meta, blocks: blocks(meta, await citedWorks(works, locale), m) };
}

async function wordFile(drawing: Drawing): Promise<ExportFile> {
  const { blocks, meta, m } = await drawn(drawing);
  return { name: `${drawing.name}.docx`, type: DOCX, body: await renderDocx(blocks, meta, m.exports) };
}

async function printPage(drawing: Drawing): Promise<string> {
  const { blocks, meta, locale } = await drawn(drawing);
  return printHtml(blocks, meta, locale);
}

async function topicDrawing(slug: string, drafts: boolean): Promise<Drawing | null> {
  const topic = await getPublishedTopic(slug, drafts);
  return (
    topic && {
      name: `manba-${topic.slug}`,
      title: topic.title,
      draft: topic.status !== "published",
      works: worksOfTopic(topic),
      blocks: (meta, works, m) => topicBlocks(topic, meta, works, m),
    }
  );
}

async function encyclopediaDrawing(): Promise<Drawing> {
  const data = await getEncyclopedia();
  return {
    name: "manba-encyclopedia",
    title: messagesFor(activeLocale()).exports.wholeTitle,
    draft: false,
    works: [
      ...data.topics.flatMap(worksOfTopic),
      ...data.terms.flatMap(worksOfTerm),
      ...data.parallels.flatMap(worksOfParallel),
      ...worksOfDates(data.sira, data.history),
    ],
    blocks: (meta, works, m) => encyclopediaBlocks(data, meta, works, m),
  };
}

// A topic as a Word file. Readers get published topics only; with drafts
// (an administrator) any status, marked as a draft on every page.
export async function topicWordFile(slug: string, drafts: boolean): Promise<ExportFile | null> {
  const drawing = await topicDrawing(slug, drafts);
  return drawing && wordFile(drawing);
}

// The page a PDF is printed from (scripts/print-pdf.mjs): published topics only.
export async function topicPrintPage(slug: string): Promise<string | null> {
  const drawing = await topicDrawing(slug, false);
  return drawing && printPage(drawing);
}

export async function encyclopediaPrintPage(): Promise<string> {
  return printPage(await encyclopediaDrawing());
}

// Readers who ask at the same moment share one build: the book is the
// heaviest thing the site makes, and its server is small.
let building: { locale: string; file: Promise<ExportFile> } | null = null;

// «Энциклопедия целиком»: everything published, in one Word file.
export async function encyclopediaWordFile(): Promise<ExportFile> {
  const locale = activeLocale();
  if (building?.locale === locale) return building.file;
  const current = { locale, file: encyclopediaDrawing().then(wordFile) };
  building = current;
  try {
    return await current.file;
  } finally {
    if (building === current) building = null;
  }
}
