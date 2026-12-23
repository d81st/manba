import "server-only";
import { db } from "@/shared/db";
import { matchConditions } from "@/shared/text/search-sql";
import { SEARCH_LIMIT } from "../quran.constants";
import type { Locale } from "@/shared/i18n/locale";
import type { AyahTranslation, ListedAyah, SearchResult } from "../quran.types";
import { firstTranslation, type HitRow, hits, toResult } from "./quran.sql";

// An ayah matches when every pattern is found in any published original
// Arabic version (Uthmani or standard spelling). "diacritics" picks the
// vocalized search column, "language" the translation beside the ayah.
export async function searchText(patterns: string[], diacritics: boolean, language: Locale): Promise<SearchResult> {
  const match = matchConditions("m", patterns, diacritics, 1, true);
  const { rows } = await db().query<HitRow>(
    `${hits(firstTranslation(language))} AND a.address IN (
       SELECT m.address FROM texts m JOIN text_versions mv ON mv.id = m.version_id
       WHERE mv.work_id = 'quran' AND mv.language = 'ar' AND mv.kind = 'original'
         AND mv.status = 'published' AND ${match.sql})
     ORDER BY a.ordinal LIMIT ${SEARCH_LIMIT}`,
    match.params,
  );
  return toResult(rows);
}

// Ayahs with a translation in that language that has every pattern (its search form,
// plain-key.ts), each beside the first translation where they were found.
export async function searchTranslation(patterns: string[], language: Locale): Promise<SearchResult> {
  const match = matchConditions("m", patterns, false, 1, true);
  const { rows } = await db().query<HitRow>(
    `${hits(`
       SELECT DISTINCT ON (m.address) m.address, m.content, mv.translator, mv.language
       FROM texts m JOIN text_versions mv ON mv.id = m.version_id
       WHERE mv.work_id = 'quran' AND mv.language = '${language}' AND mv.kind = 'translation'
         AND mv.status = 'published' AND ${match.sql}
       ORDER BY m.address, mv.reading_order, mv.created_at, mv.id`)} AND tr.address IS NOT NULL
     ORDER BY a.ordinal LIMIT ${SEARCH_LIMIT}`,
    match.params,
  );
  return toResult(rows);
}

export async function getAyahs(sura: number, from: number, to: number, language: Locale): Promise<SearchResult> {
  const { rows } = await db().query<HitRow>(
    `${hits(firstTranslation(language))} AND a.address <@ $1::ltree
       AND split_part(a.address::text, '.', 3)::int BETWEEN $2 AND $3
     ORDER BY a.ordinal`,
    [`quran.${sura}`, from, to],
  );
  return toResult(rows);
}

// The first translation of these ayahs in that language, with its markup, for
// the other sections (the assistant, the debates).
export async function getAyahTranslations(addresses: string[], language: Locale): Promise<Map<string, string>> {
  if (addresses.length === 0) return new Map();
  const { rows } = await db().query<{ address: string; content: string }>(
    `SELECT tr.address::text AS address, tr.content FROM (${firstTranslation(language)}) tr WHERE tr.address = ANY ($1::extensions.ltree[])`,
    [addresses],
  );
  return new Map(rows.map((row) => [row.address, row.content]));
}

// Whose translation getAyahTranslations gives.
export async function getAyahTranslator(language: Locale): Promise<string | null> {
  const { rows } = await db().query<{ name: string }>(
    `SELECT coalesce(translator, title) AS name FROM text_versions
     WHERE work_id = 'quran' AND language = $1 AND kind = 'translation' AND status = 'published'
     ORDER BY reading_order, created_at, id LIMIT 1`,
    [language],
  );
  return rows[0]?.name ?? null;
}

// The same ayahs, each with the translations of that language: the first in the
// reading order, and the others to compare it with.
export async function withAyahTranslations<T extends { address: string }>(
  ayahs: T[],
  language: Locale,
): Promise<(T & Pick<ListedAyah, "translation" | "others">)[]> {
  if (ayahs.length === 0) return [];
  const { rows } = await db().query<AyahTranslation & { address: string }>(
    `SELECT t.address::text, t.content, v.language, coalesce(v.translator, v.title) AS by,
            concat_ws(' ', substring(s.title from '^[^:]+'), s.version) AS source
     FROM text_versions v
     JOIN sources s ON s.id = v.source_id
     JOIN texts t ON t.version_id = v.id AND t.address = ANY ($1::extensions.ltree[])
     WHERE v.work_id = 'quran' AND v.language = $2 AND v.kind = 'translation' AND v.status = 'published'
     ORDER BY v.reading_order, v.created_at, v.id`,
    [ayahs.map((a) => a.address), language],
  );
  const found = new Map<string, AyahTranslation[]>();
  for (const { address, ...translation } of rows) found.set(address, [...(found.get(address) ?? []), translation]);
  return ayahs.map((ayah) => {
    const [translation = null, ...others] = found.get(ayah.address) ?? [];
    return { ...ayah, translation, others };
  });
}

// ============ Map ============

// Addresses ("2:255") of every ayah matching a text search, without a limit.
export async function searchAddresses(patterns: string[], diacritics: boolean): Promise<string[]> {
  const match = matchConditions("m", patterns, diacritics, 1, true);
  const { rows } = await db().query<{ address: string }>(
    `SELECT DISTINCT a.address::text AS address, a.ordinal
     FROM texts m
     JOIN text_versions mv ON mv.id = m.version_id
     JOIN addresses a ON a.address = m.address
     WHERE mv.work_id = 'quran' AND mv.language = 'ar' AND mv.kind = 'original'
       AND mv.status = 'published' AND a.level = 'ayah' AND a.status = 'active'
       AND ${match.sql}
     ORDER BY a.ordinal`,
    match.params,
  );
  return rows.map((row) => row.address.split(".").slice(1).join(":"));
}
