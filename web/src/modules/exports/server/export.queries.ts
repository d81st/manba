import "server-only";
import { db } from "@/shared/db";
import type { CitedWork } from "../export.types";

// The cited works with the source and the license of the quoted text of each:
// the Arabic one, and for a text of another religion the original and the translation.
export async function citedWorks(ids: string[], locale: string): Promise<CitedWork[]> {
  const { rows } = await db().query<CitedWork>(
    `SELECT coalesce(w.titles->>$2, w.titles->>'ru', w.titles->>'ar', w.id) AS title,
            s.title AS source, s.license
     FROM works w
     JOIN text_versions v ON v.work_id = w.id AND v.is_primary AND v.status = 'published'
     JOIN sources s ON s.id = v.source_id
     WHERE w.id = ANY($1::text[]) AND (v.language = 'ar' OR w.canon = 'external')
     ORDER BY w.id, v.kind`,
    [[...new Set(ids)], locale],
  );
  return rows.sort((a, b) => a.title.localeCompare(b.title, locale));
}
