import "server-only";
import { db } from "@/shared/db";
import { conflictOf } from "@/shared/forms/revision.server";
import { type PhraseInput, plainWords } from "../phrases.validation";

// ============ Admin: the phrases (migration 122) ============

export async function savePhrase(id: number | null, input: PhraseInput, actor: string, base: string | null = null): Promise<{ problem?: string }> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const undo = async (problem: string) => {
      await client.query("ROLLBACK");
      return { problem };
    };
    if (await conflictOf(client, "phrase", id, base)) return await undo("conflict");
    const taken = await client.query("SELECT 1 FROM phrases WHERE slug = $1 AND id IS DISTINCT FROM $2", [input.slug, id]);
    if (taken.rowCount) return await undo("slugTaken");
    const texts = await client.query<{ address: string; content: string }>(
      `SELECT t.address::text, t.content FROM texts t
       JOIN text_versions v ON v.id = t.version_id AND v.language = 'ru' AND v.status = 'published'
       WHERE t.address = ANY ($1::extensions.ltree[])`,
      [[input.address, ...input.near]],
    );
    if ([input.address, ...input.near].some((a) => !texts.rows.some((r) => r.address === a))) return await undo("refs");
    // Word for word: the phrase must stand in a translation of its address.
    if (!texts.rows.some((r) => r.address === input.address && plainWords(r.content).includes(input.excerpt))) return await undo("words");

    const snapshot = async (phrase: number) =>
      (await client.query("SELECT slug, address::text, excerpt, near, note, note_en, hard, status FROM phrases WHERE id = $1", [phrase])).rows[0];
    const before = id ? await snapshot(id) : null;
    if (id && !before) return await undo("invalid");
    const values = [input.slug, input.address, input.excerpt, input.near, input.note, input.noteEn, input.hard, input.status, actor];
    const { rows } = id
      ? await client.query<{ id: number }>(
          `UPDATE phrases SET slug = $1, address = $2::extensions.ltree, excerpt = $3, near = $4, note = $5, note_en = $6, hard = $7,
                  status = $8, updated_by = $9, updated_at = now() WHERE id = $10 RETURNING id::int`,
          [...values, id],
        )
      : await client.query<{ id: number }>(
          `INSERT INTO phrases (slug, address, excerpt, near, note, note_en, hard, status, created_by, updated_by, sort)
           SELECT $1, $2::extensions.ltree, $3, $4, $5, $6, $7, $8, $9, $9, coalesce(max(sort), 0) + 10 FROM phrases RETURNING id::int`,
          values,
        );
    const phrase = rows[0].id;
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
       VALUES ('phrase', $1, $2, $3, $4, '', $5)`,
      [String(phrase), id ? "updated" : "created", before ? JSON.stringify(before) : null, JSON.stringify(await snapshot(phrase)), actor],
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

// Publishes one phrase, or every one that waits for a check.
export async function publishPhrases(id: number | null, actor: string): Promise<number> {
  const { rowCount } = await db().query(
    `WITH done AS (
       UPDATE phrases SET status = 'published', updated_by = $2, updated_at = now()
       WHERE status = 'review' AND ($1::bigint IS NULL OR id = $1) RETURNING id
     )
     INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
     SELECT 'phrase', id::text, 'updated', '{"status": "review"}', '{"status": "published"}', '', $2 FROM done`,
    [id, actor],
  );
  return rowCount ?? 0;
}
