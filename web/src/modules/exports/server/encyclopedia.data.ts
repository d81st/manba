import "server-only";
import { getPublishedTerm, listPublishedTerms } from "@/modules/glossary/server";
import { getHistoryEvents } from "@/modules/history/server";
import { getParallel, listParallels } from "@/modules/origins/server";
import { getSiraData } from "@/modules/sira/server";
import { activeLocale } from "@/shared/i18n";
import { getPublishedTopic, listPublishedTopics } from "@/modules/topics/server";
import type { EncyclopediaData } from "../encyclopedia.blocks";

// Everything published, read one page after another: the database pool has
// five connections, and the readers of the site need them too.
async function each<T>(slugs: string[], read: (slug: string) => Promise<T | null>): Promise<T[]> {
  const out: T[] = [];
  for (const slug of slugs) {
    const item = await read(slug);
    if (item) out.push(item);
  }
  return out;
}

export async function getEncyclopedia(): Promise<EncyclopediaData> {
  const locale = activeLocale();
  const topics = (await listPublishedTopics()).sort((a, b) => a.id - b.id);
  const terms = await listPublishedTerms();
  return {
    topics: await each(topics.map((t) => t.slug), (slug) => getPublishedTopic(slug, locale)),
    terms: await each(terms.map((t) => t.slug), (slug) => getPublishedTerm(slug, locale)),
    sira: await getSiraData(false),
    history: await getHistoryEvents(false),
    parallels: await each((await listParallels(false)).map((p) => p.slug), (slug) => getParallel(slug, false, locale)),
  };
}
