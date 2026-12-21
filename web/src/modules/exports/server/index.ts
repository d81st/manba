// Server side of the exports module: files to download built from the data
// of the site. Import from "@/modules/exports/server".
import "server-only";
import { activeLocale, getMessages, messagesFor } from "@/shared/i18n";
import { getPublishedTopic } from "@/modules/topics/server";
import { topicBlocks } from "../topic.blocks";
import { renderDocx } from "./docx.render";
import { citedWorks } from "./export.queries";

export type ExportFile = { name: string; type: string; body: Buffer };

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// A topic as a Word file. Readers get published topics only; with drafts
// (an administrator) any status, marked as a draft on every page.
export async function topicWordFile(slug: string, drafts: boolean): Promise<ExportFile | null> {
  const topic = await getPublishedTopic(slug, drafts);
  if (!topic) return null;
  const locale = activeLocale();
  const m = messagesFor(locale);
  const meta = {
    title: topic.title,
    draft: topic.status !== "published",
    builtAt: new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date()),
  };
  const works = await citedWorks(topic.id, locale);
  const body = await renderDocx(topicBlocks(topic, meta, works, m), meta, getMessages().exports);
  return { name: `manba-${topic.slug}.docx`, type: DOCX, body };
}
