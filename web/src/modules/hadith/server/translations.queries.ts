import "server-only";
import { db } from "@/shared/db";
import type { HadithTranslationText } from "../hadith.types";

// Published Russian translations of these texts, by address.
export async function getHadithTranslations(addresses: string[]): Promise<Map<string, HadithTranslationText>> {
  if (addresses.length === 0) return new Map();
  const { rows } = await db().query<HadithTranslationText & { address: string }>(
    `SELECT DISTINCT ON (t.address) t.address::text, t.content AS text, m.url, m.share::float8 AS share
     FROM texts t
     JOIN text_versions v ON v.id = t.version_id AND v.language = 'ru' AND v.kind = 'translation' AND v.status = 'published'
     JOIN text_matches m ON m.address = t.address AND m.version_id = t.version_id
     WHERE t.address = ANY ($1::extensions.ltree[])
     ORDER BY t.address, v.reading_order, v.created_at DESC`,
    [addresses],
  );
  return new Map(rows.map(({ address, ...translation }) => [address, translation]));
}
