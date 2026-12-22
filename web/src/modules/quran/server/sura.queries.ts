import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/shared/db";
import type { Attribution, Segment, Sura, SuraSummary } from "../quran.types";
import { translationKey } from "../quran.translation-choice";
import { SURA_SUMMARY, type SummaryRow, toSummary, TRANSLATIONS } from "./quran.sql";

export async function listSuras(): Promise<SuraSummary[]> {
  "use cache";
  cacheTag("quran");
  cacheLife("hours");
  const { rows } = await db().query<SummaryRow>(`${SURA_SUMMARY} ORDER BY 1`);
  return rows.map(toSummary);
}

export async function getSura(number: number): Promise<Sura | null> {
  "use cache";
  cacheTag("quran");
  cacheLife("hours");
  const address = `quran.${number}`;
  const summary = await db().query<SummaryRow>(`${SURA_SUMMARY} AND a.address = $1::ltree`, [address]);
  if (!summary.rows[0]) return null;

  // The primary published Arabic version: Hafs, Uthmani script.
  const translations = await db().query<
    Attribution & { id: string; language: string; version_title: string; translator: string | null; verification: string }
  >(TRANSLATIONS);
  const segments = await db().query<{ address: string; level: Segment["level"]; text: string; translations: Record<string, string> | null }>(
    `SELECT a.address::text AS address, a.level, t.content AS text, r.translations
     FROM addresses a
     JOIN texts t ON t.address = a.address
     JOIN text_versions v ON v.id = t.version_id
     LEFT JOIN LATERAL (SELECT jsonb_object_agg(x.version_id, x.content) AS translations
       FROM texts x WHERE x.address = a.address AND x.version_id = ANY ($2)) r ON true
     WHERE a.address <@ $1::ltree AND a.level IN ('basmala', 'ayah') AND a.status = 'active'
       AND v.work_id = 'quran' AND v.language = 'ar' AND v.is_primary AND v.status = 'published'
     ORDER BY a.ordinal`,
    [address, translations.rows.map((v) => v.id)],
  );
  const source = await db().query<Attribution>(
    `SELECT s.title, s.url, s.license, s.version
     FROM text_versions v JOIN sources s ON s.id = v.source_id
     WHERE v.work_id = 'quran' AND v.language = 'ar' AND v.is_primary AND v.status = 'published'`,
  );

  return {
    ...toSummary(summary.rows[0]),
    segments: segments.rows.map((row) => ({
      ...row,
      translations: row.translations ?? {},
      number: Number(row.address.split(".")[2]),
    })),
    attribution: source.rows[0] ?? null,
    translations: translations.rows.map(({ version_title, translator, ...tr }) => ({
      ...tr,
      key: translationKey(tr.id),
      name: translator ?? version_title,
      versionTitle: version_title,
    })),
  };
}
