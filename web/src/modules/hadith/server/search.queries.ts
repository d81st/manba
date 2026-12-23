import "server-only";
import { db } from "@/shared/db";
import { matchConditions } from "@/shared/text/search-sql";
import { COLLECTION_ORDER } from "@/shared/addresses/hadith-query";
import { HADITH_SEARCH_LIMIT } from "../hadith.constants";
import { shortTitle } from "../hadith.format";
import type { HadithHit } from "../hadith.types";
import { PATH } from "./hadith.sql";
import { getHadithTranslations } from "./translations.queries";

const PRIMARY_ARABIC = "v.is_primary AND v.status = 'published' AND v.language = 'ar'";

// Hadiths of all published collections whose search form contains every pattern.
export function searchHadith(patterns: string[], diacritics: boolean) {
  return search(
    matchConditions("t", patterns, diacritics, 1, true),
    `texts t JOIN text_versions v ON v.id = t.version_id AND ${PRIMARY_ARABIC}`,
  );
}

// Hadiths whose translation of that language has every pattern (its search form, plain-key.ts).
export function searchHadithTranslations(patterns: string[], language: "ru" | "en") {
  return search(
    matchConditions("m", patterns, false, 1, true),
    `texts m
     JOIN text_versions mv ON mv.id = m.version_id AND mv.language = '${language}' AND mv.kind = 'translation' AND mv.status = 'published'
     JOIN text_versions v ON v.work_id = mv.work_id AND ${PRIMARY_ARABIC}
     JOIN texts t ON t.address = m.address AND t.version_id = v.id`,
  );
}

async function search(
  match: ReturnType<typeof matchConditions>,
  from: string,
): Promise<{ hits: HadithHit[]; total: number }> {
  const order = `$${match.params.length + 1}::text[]`;
  const { rows } = await db().query<Omit<HadithHit, "translation"> & { total: number; workShort: string | null }>(
    `SELECT h.*, ${PATH("h.address")} AS path,
            (SELECT count(*)::int FROM section_items s
             WHERE s.version_id = h.version_id AND s.address <@ subpath(h.address, 0, 2)) AS variants
     FROM (
       SELECT w.id AS work, w.titles->>'ru' AS "workTitle", w.titles->>'ru-short' AS "workShort",
              t.version_id, t.address, i.book, t.content AS text, count(*) OVER ()::int AS total,
              w.authority_sunni AS authority, a.ordinal
       FROM ${from}
       JOIN works w ON w.id = v.work_id AND w.category = 'hadith'
       JOIN section_items i ON i.version_id = t.version_id AND i.address = t.address
       JOIN addresses a ON a.address = t.address
       WHERE ${match.sql}
       ORDER BY w.authority_sunni NULLS LAST, array_position(${order}, w.id) NULLS LAST, w.id, a.ordinal
       LIMIT ${HADITH_SEARCH_LIMIT}
     ) h
     ORDER BY h.authority NULLS LAST, array_position(${order}, h.work) NULLS LAST, h.work, h.ordinal`,
    [...match.params, COLLECTION_ORDER],
  );
  const addressOf = (row: { work: string; path: number[] }) => [row.work, ...row.path].join(".");
  const translations = await getHadithTranslations(rows.map(addressOf));
  const hits = rows.map((row) => ({
    work: row.work,
    workTitle: shortTitle(row.workTitle, row.workShort),
    path: row.path,
    variants: row.variants,
    book: row.book,
    text: row.text,
    translation: translations.get(addressOf(row)) ?? null,
  }));
  return { hits, total: rows[0]?.total ?? 0 };
}
