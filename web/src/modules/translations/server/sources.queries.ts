import "server-only";
import { cacheLife } from "next/cache";
import { db } from "@/shared/db";
import type { TranslationSource, TranslationSources } from "../translations.types";

const WORKING = "manba.working";

// One work may have several parts of the working translation.
function add(works: { title: string; texts: number }[], item: { title: string; texts: number }) {
  const known = works.find((w) => w.title === item.title);
  if (known) known.texts += item.texts;
  else works.push(item);
}

// Every published translation of the library by its translator, with the works
// and the number of texts it covers. It changes only when texts are loaded.
export async function getTranslationSources(): Promise<TranslationSources> {
  "use cache";
  cacheLife("hours");
  const [versions, quotes] = await Promise.all([
    db().query<Omit<TranslationSource, "works"> & { source: string; work: string; texts: number }>(
      `SELECT v.source_id AS source, coalesce(v.translator, v.title) AS name, s.title, s.url, s.license, v.language,
              coalesce(w.titles->>'ru-short', w.titles->>'ru', w.id) AS work, sum(c.n)::int AS texts
       FROM text_versions v
       JOIN sources s ON s.id = v.source_id
       JOIN works w ON w.id = v.work_id
       JOIN (SELECT version_id, count(*) AS n FROM texts
             WHERE version_id = ANY (ARRAY(SELECT id FROM text_versions WHERE kind = 'translation' AND status = 'published'))
             GROUP BY 1) c ON c.version_id = v.id
       GROUP BY v.source_id, name, s.title, s.url, s.license, v.language, w.id, w.titles
       ORDER BY v.language = 'ru' DESC, min(v.reading_order), sum(c.n) DESC, name`,
    ),
    db().query<{ ru: number; en: number }>(
      `SELECT count(*) FILTER (WHERE language = 'ru')::int AS ru, count(*) FILTER (WHERE language = 'en')::int AS en
       FROM quote_translations WHERE version_id IS NULL`,
    ),
  ]);
  const { ru, en } = quotes.rows[0];
  const working: TranslationSources["working"] = { ru: { works: [], quotes: ru }, en: { works: [], quotes: en } };
  const published = new Map<string, TranslationSource>();
  for (const { source, work, texts, ...rest } of versions.rows) {
    const item = { title: work, texts };
    if (source === WORKING) add(working[rest.language as "ru" | "en"].works, item);
    else {
      const known = published.get(source) ?? { ...rest, works: [] };
      known.works.push(item);
      published.set(source, known);
    }
  }
  return { published: [...published.values()], working };
}
