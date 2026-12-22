// Shared pieces of the Quran queries (internal to the module's server side).
import "server-only";
import type { Locale } from "@/shared/i18n/locale";
import type { SearchResult, SuraSummary } from "../quran.types";

// The published translations: Russian, then English, each in their reading order.
export const TRANSLATIONS = `
  SELECT v.id, v.language, v.title AS version_title, v.translator, v.verification, s.title, s.url, s.license, s.version
  FROM text_versions v JOIN sources s ON s.id = v.source_id
  WHERE v.work_id = 'quran' AND v.language IN ('ru', 'en') AND v.kind = 'translation' AND v.status = 'published'
  ORDER BY v.language = 'ru' DESC, v.reading_order, v.created_at, v.id`;

export const SURA_SUMMARY = `
  SELECT split_part(a.address::text, '.', 2)::int AS number,
         a.names,
         (SELECT count(*)::int FROM addresses x
           WHERE x.level = 'ayah' AND x.address <@ a.address) AS ayahs,
         (SELECT c.value FROM classifications c
           WHERE c.address = a.address AND c.kind = 'revelation_place'
             AND c.recognition = 'tradition' LIMIT 1) AS revelation_place
  FROM addresses a
  WHERE a.work_id = 'quran' AND a.level = 'sura' AND a.status = 'active'`;

export type SummaryRow = { number: number; names: SuraSummary["names"]; ayahs: number; revelation_place: string | null };

export function toSummary(row: SummaryRow): SuraSummary {
  return { number: row.number, names: row.names, ayahs: row.ayahs, revelationPlace: row.revelation_place };
}

// One translation for each ayah: the first of that language in the reading order.
export const firstTranslation = (language: Locale) => `
  SELECT m.address, m.content, mv.translator, mv.language FROM texts m JOIN text_versions mv ON mv.id = m.version_id
  WHERE mv.id = (SELECT id FROM text_versions
    WHERE work_id = 'quran' AND language = '${language}' AND kind = 'translation' AND status = 'published'
    ORDER BY reading_order, created_at, id LIMIT 1)`;

// Ayahs of the primary published Arabic version, with the sura name, the
// standard-spelling text (another published original version) and the
// translation beside them ("translations": address, content, translator, language).
export const hits = (translations: string) => `
  SELECT a.address::text AS address, t.content AS text, alt.content AS alt, tr.content AS translation, tr.translator, tr.language,
         s.names->>'translit' AS sura_name, count(*) OVER () AS total
  FROM texts t
  JOIN addresses a ON a.address = t.address
  JOIN addresses s ON s.address = subpath(a.address, 0, 2)
  JOIN text_versions v ON v.id = t.version_id
  LEFT JOIN texts alt ON alt.address = a.address AND alt.version_id = (
    SELECT id FROM text_versions
    WHERE work_id = 'quran' AND language = 'ar' AND kind = 'original'
      AND script = 'imlaei' AND status = 'published'
    ORDER BY id LIMIT 1)
  LEFT JOIN (${translations}) tr ON tr.address = a.address
  WHERE v.work_id = 'quran' AND v.language = 'ar' AND v.is_primary AND v.status = 'published'
    AND a.level = 'ayah' AND a.status = 'active'`;

export type HitRow = {
  address: string;
  text: string;
  alt: string | null;
  translation: string | null;
  translator: string | null;
  language: string | null;
  sura_name: string;
  total: string;
};

export function toResult(rows: HitRow[]): SearchResult {
  return {
    total: Number(rows[0]?.total ?? 0),
    hits: rows.map((row) => {
      const [, sura, ayah] = row.address.split(".");
      return {
        address: row.address,
        sura: Number(sura),
        ayah: Number(ayah),
        suraName: row.sura_name,
        text: row.text,
        alt: row.alt,
        translation: row.translation,
        translationLanguage: row.language,
        translator: row.translator,
      };
    }),
  };
}
