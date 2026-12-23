import "server-only";
import { db } from "@/shared/db";
import type { HadithTranslationText } from "../hadith.types";

// Published translations of these texts, by address: of each language, one
// with a page in its source, else the working one (reading_order). The Russian
// one has the English beside it; the page turns them round for an English reader.
export async function getHadithTranslations(addresses: string[]): Promise<Map<string, HadithTranslationText>> {
  if (addresses.length === 0) return new Map();
  const { rows } = await db().query<HadithTranslationText & { address: string }>(
    `SELECT DISTINCT ON (t.address, v.language) t.address::text, v.language, t.content AS text, m.url, COALESCE(m.share, 1)::float8 AS share,
            m.url IS NULL AS working, n.note, s.version
     FROM texts t
     JOIN text_versions v ON v.id = t.version_id AND v.language IN ('ru', 'en') AND v.kind = 'translation' AND v.status = 'published'
     JOIN sources s ON s.id = v.source_id
     LEFT JOIN text_matches m ON m.address = t.address AND m.version_id = t.version_id
     LEFT JOIN translation_notes n ON n.address = t.address AND n.version_id = t.version_id
     WHERE t.address = ANY ($1::extensions.ltree[])
     ORDER BY t.address, v.language DESC, v.reading_order, v.created_at DESC`,
    [addresses],
  );
  const out = new Map<string, HadithTranslationText>();
  for (const { address, ...translation } of rows) {
    const russian = out.get(address);
    out.set(address, russian ? { ...russian, other: translation } : translation);
  }
  return out;
}
