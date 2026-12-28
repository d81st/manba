import "server-only";
import { db } from "@/shared/db";
import { conflictOf } from "@/shared/forms/revision.server";
import type { PathInput } from "../paths.validation";

// ============ Admin: the paths (migration 123) ============

export async function savePath(id: number | null, input: PathInput, actor: string, base: string | null = null): Promise<{ problem?: string }> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const undo = async (problem: string) => {
      await client.query("ROLLBACK");
      return { problem };
    };
    if (await conflictOf(client, "path", id, base)) return await undo("conflict");
    const taken = await client.query("SELECT 1 FROM paths WHERE slug = $1 AND id IS DISTINCT FROM $2", [input.slug, id]);
    if (taken.rowCount) return await undo("slugTaken");
    // The addresses must be in the library: a step never points at nothing.
    const wanted = [...new Set(input.steps.flatMap((s) => s.addresses))];
    const known = await client.query("SELECT 1 FROM addresses WHERE address = ANY ($1::extensions.ltree[])", [wanted]);
    if (known.rowCount !== wanted.length) return await undo("steps");

    const snapshot = async (path: number) =>
      (
        await client.query(
          `SELECT slug, title, title_en, answers, hard, status,
                  (SELECT json_agg(json_build_array(s.heading, s.heading_en, s.addresses::text[]) ORDER BY s.position) FROM path_steps s WHERE s.path_id = p.id) AS steps
           FROM paths p WHERE id = $1`,
          [path],
        )
      ).rows[0];
    const before = id ? await snapshot(id) : null;
    if (id && !before) return await undo("invalid");
    const values = [input.slug, input.title, input.titleEn, input.answers, input.hard, input.status, actor];
    const { rows } = id
      ? await client.query<{ id: number }>(
          `UPDATE paths SET slug = $1, title = $2, title_en = $3, answers = $4, hard = $5, status = $6, updated_by = $7, updated_at = now()
           WHERE id = $8 RETURNING id::int`,
          [...values, id],
        )
      : await client.query<{ id: number }>(
          `INSERT INTO paths (slug, title, title_en, answers, hard, status, created_by, updated_by, sort)
           SELECT $1, $2, $3, $4, $5, $6, $7, $7, coalesce(max(sort), 0) + 10 FROM paths RETURNING id::int`,
          values,
        );
    const path = rows[0].id;
    await client.query("DELETE FROM path_steps WHERE path_id = $1", [path]);
    for (const [i, step] of input.steps.entries()) {
      await client.query("INSERT INTO path_steps (path_id, position, heading, heading_en, addresses) VALUES ($1, $2, $3, $4, $5::extensions.ltree[])", [
        path,
        i + 1,
        step.heading,
        step.headingEn,
        step.addresses,
      ]);
    }
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
       VALUES ('path', $1, $2, $3, $4, '', $5)`,
      [String(path), id ? "updated" : "created", before ? JSON.stringify(before) : null, JSON.stringify(await snapshot(path)), actor],
    );
    await client.query("COMMIT");
    return {};
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Publishes one path, or every one that waits for a check.
export async function publishPaths(id: number | null, actor: string): Promise<number> {
  const { rowCount } = await db().query(
    `WITH done AS (
       UPDATE paths SET status = 'published', updated_by = $2, updated_at = now()
       WHERE status = 'review' AND ($1::bigint IS NULL OR id = $1) RETURNING id
     )
     INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
     SELECT 'path', id::text, 'updated', '{"status": "review"}', '{"status": "published"}', '', $2 FROM done`,
    [id, actor],
  );
  return rowCount ?? 0;
}
