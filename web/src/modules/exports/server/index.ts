// Server side of the exports module: files to download built from the data
// of the site. Import from "@/modules/exports/server".
import "server-only";
import { getSession } from "@/shared/auth/auth";
import type { Session } from "@/shared/auth/session";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages, messagesFor } from "@/shared/i18n";
import { acquireFile } from "@/shared/load";
import { getPublishedTopic } from "@/modules/topics/server";
import type { Block, CitedWork, DocumentMeta } from "../export.types";
import { encyclopediaBlocks } from "../encyclopedia.blocks";
import { worksOfDates, worksOfParallel, worksOfTerm, worksOfTopic } from "../export.works";
import { printHtml } from "../print.html";
import { topicBlocks } from "../topic.blocks";
import { renderDocx } from "./docx.render";
import { getEncyclopedia } from "./encyclopedia.data";
import { renderEpub } from "./epub.render";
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

const NOT_FOUND = () => new Response("Not found", { status: 404 });

// Every address that gives a file goes through one of these two. The session
// is checked here as well as in src/proxy.ts.
export async function readerFile(give: (session: Session) => Promise<Response | null>): Promise<Response> {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  if (!isDatabaseConfigured()) return NOT_FOUND();
  return (await give(session)) ?? NOT_FOUND();
}

// The same for a file that is built on request: one at a time (shared/load.ts).
export function builtFile(build: (session: Session) => Promise<Response | null>): Promise<Response> {
  return readerFile(async (session) => {
    const release = acquireFile(session.login);
    if (!release) {
      return new Response(getMessages().exports.busy, {
        status: 429,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "30" },
      });
    }
    return build(session).finally(release);
  });
}

// The page a PDF is printed from.
export function printResponse(html: string): Response {
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } });
}

// A topic's slug as it comes in an address.
export const isSlug = (slug: string) => /^[a-z][a-z0-9-]*$/.test(slug);

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const EPUB = "application/epub+zip";

type Messages = ReturnType<typeof messagesFor>;
// What one file is made of; the renderers below turn it into Word, an e-book or a page for printing.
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

async function epubFile(drawing: Drawing): Promise<ExportFile> {
  const { blocks, meta, m, locale } = await drawn(drawing);
  const labels = { contents: m.exports.contents, rights: m.exports.sourcesHint };
  return { name: `${drawing.name}.epub`, type: EPUB, body: await renderEpub(drawing.name, blocks, meta, locale, labels) };
}

async function printPage(drawing: Drawing): Promise<string> {
  const { blocks, meta, locale } = await drawn(drawing);
  return printHtml(blocks, meta, locale);
}

async function topicDrawing(slug: string, drafts: boolean): Promise<Drawing | null> {
  const topic = await getPublishedTopic(slug, activeLocale(), drafts);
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

// A published topic as an e-book.
export async function topicEpubFile(slug: string): Promise<ExportFile | null> {
  const drawing = await topicDrawing(slug, false);
  return drawing && epubFile(drawing);
}

// The page a PDF is printed from (scripts/print-pdf.mjs): published topics only.
export async function topicPrintPage(slug: string): Promise<string | null> {
  const drawing = await topicDrawing(slug, false);
  return drawing && printPage(drawing);
}

export async function encyclopediaPrintPage(): Promise<string> {
  return printPage(await encyclopediaDrawing());
}

// The whole encyclopedia is the heaviest thing the site makes, and its server
// is small: readers who ask for the same file at one moment share one build,
// and builds of different files go one after another.
const building = new Map<string, Promise<ExportFile>>();
let last: Promise<unknown> = Promise.resolve();

function shared(key: string, build: () => Promise<ExportFile>): Promise<ExportFile> {
  const running = building.get(key);
  if (running) return running;
  const file = last.then(build).finally(() => building.delete(key));
  building.set(key, file);
  last = file.catch(() => undefined);
  return file;
}

// «Энциклопедия целиком»: everything published, in one file.
export function encyclopediaWordFile(): Promise<ExportFile> {
  return shared(`word:${activeLocale()}`, async () => wordFile(await encyclopediaDrawing()));
}

export function encyclopediaEpubFile(): Promise<ExportFile> {
  return shared(`epub:${activeLocale()}`, async () => epubFile(await encyclopediaDrawing()));
}
