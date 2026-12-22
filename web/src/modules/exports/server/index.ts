// Server side of the exports module: files to download built from the data
// of the site. Import from "@/modules/exports/server".
import "server-only";
import { activeLocale, messagesFor } from "@/shared/i18n";
import { getPublishedTopic } from "@/modules/topics/server";
import type { Block, CitedWork, DocumentMeta } from "../export.types";
import { encyclopediaBlocks } from "../encyclopedia.blocks";
import { worksOfDates, worksOfTerm, worksOfTopic } from "../export.works";
import { topicBlocks } from "../topic.blocks";
import { renderDocx } from "./docx.render";
import { getEncyclopedia } from "./encyclopedia.data";
import { citedWorks } from "./export.queries";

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

type Drawing = { name: string; title: string; draft: boolean; works: string[] };
type Messages = ReturnType<typeof messagesFor>;

async function wordFile(
  { name, title, draft, works }: Drawing,
  draw: (meta: DocumentMeta, works: CitedWork[], m: Messages) => Block[],
): Promise<ExportFile> {
  const locale = activeLocale();
  const m = messagesFor(locale);
  const builtAt = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date());
  const meta = { title, draft, builtAt };
  const blocks = draw(meta, await citedWorks(works, locale), m);
  return { name, type: DOCX, body: await renderDocx(blocks, meta, m.exports) };
}

// A topic as a Word file. Readers get published topics only; with drafts
// (an administrator) any status, marked as a draft on every page.
export async function topicWordFile(slug: string, drafts: boolean): Promise<ExportFile | null> {
  const topic = await getPublishedTopic(slug, drafts);
  if (!topic) return null;
  return wordFile(
    { name: `manba-${topic.slug}.docx`, title: topic.title, draft: topic.status !== "published", works: worksOfTopic(topic) },
    (meta, works, m) => topicBlocks(topic, meta, works, m),
  );
}

// Readers who ask at the same moment share one build: the book is the
// heaviest thing the site makes, and its server is small.
let building: { locale: string; file: Promise<ExportFile> } | null = null;

// «Энциклопедия целиком»: everything published, in one Word file.
export async function encyclopediaWordFile(): Promise<ExportFile> {
  const locale = activeLocale();
  if (building?.locale === locale) return building.file;
  const current = { locale, file: buildEncyclopedia(locale) };
  building = current;
  try {
    return await current.file;
  } finally {
    if (building === current) building = null;
  }
}

async function buildEncyclopedia(locale: ReturnType<typeof activeLocale>): Promise<ExportFile> {
  const data = await getEncyclopedia();
  const works = [
    ...data.topics.flatMap(worksOfTopic),
    ...data.terms.flatMap(worksOfTerm),
    ...worksOfDates(data.sira, data.history),
  ];
  return wordFile(
    { name: "manba-encyclopedia.docx", title: messagesFor(locale).exports.wholeTitle, draft: false, works },
    (meta, cited, m) => encyclopediaBlocks(data, meta, cited, m),
  );
}
