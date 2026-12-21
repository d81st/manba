import "server-only";
import { db } from "@/shared/db";
import type { CitedWork } from "../export.types";

// The works a topic cites and the source and license of the primary text of each.
export async function citedWorks(topicId: number, locale: string): Promise<CitedWork[]> {
  const { rows } = await db().query<CitedWork>(
    `SELECT DISTINCT ON (w.id)
            coalesce(w.titles->>$2, w.titles->>'ru', w.titles->>'ar', w.id) AS title,
            s.title AS source, s.license
     FROM (SELECT DISTINCT split_part(address::text, '.', 1) AS work FROM topic_refs WHERE topic_id = $1) r
     JOIN works w ON w.id = r.work
     JOIN text_versions v ON v.work_id = w.id AND v.is_primary AND v.status = 'published'
     JOIN sources s ON s.id = v.source_id
     ORDER BY w.id, v.language <> 'ar'`,
    [topicId, locale],
  );
  return rows.sort((a, b) => a.title.localeCompare(b.title, locale));
}
