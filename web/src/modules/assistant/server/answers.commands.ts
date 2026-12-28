import "server-only";
import { db } from "@/shared/db";
import { conflictOf } from "@/shared/forms/revision.server";
import type { AnswerInput } from "../assistant.validation";

// ============ Admin: prepared answers (migration 118) ============

export async function saveAnswer(id: number | null, input: AnswerInput, actor: string, base: string | null = null): Promise<{ problem?: string }> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const undo = async (problem: string) => {
      await client.query("ROLLBACK");
      return { problem };
    };
    if (await conflictOf(client, "assistant_answer", id, base)) return await undo("conflict");
    const taken = await client.query("SELECT 1 FROM assistant_answers WHERE slug = $1 AND id IS DISTINCT FROM $2", [input.slug, id]);
    if (taken.rowCount) return await undo("slugTaken");
    // The addresses must be in the library: an answer never points at nothing.
    const known = await client.query<{ address: string }>("SELECT address::text FROM addresses WHERE address = ANY ($1::extensions.ltree[])", [
      input.refs.map((r) => r.address),
    ]);
    if (known.rows.length !== input.refs.length) return await undo("refs");

    const snapshot = async (answer: number) =>
      (
        await client.query(
          `SELECT slug, question, question_en, phrasings, related, topic, hard, status,
                  (SELECT json_agg(section || ' ' || address::text ORDER BY position) FROM assistant_answer_refs WHERE answer_id = a.id) AS refs
           FROM assistant_answers a WHERE id = $1`,
          [answer],
        )
      ).rows[0];
    const before = id ? await snapshot(id) : null;
    if (id && !before) return await undo("invalid");
    const values = [input.slug, input.question, input.questionEn, input.phrasings, input.related, input.topic || null, input.hard, input.status, actor];
    const { rows } = id
      ? await client.query<{ id: number }>(
          `UPDATE assistant_answers SET slug = $1, question = $2, question_en = $3, phrasings = $4, related = $5, topic = $6, hard = $7,
                  status = $8, updated_by = $9, updated_at = now() WHERE id = $10 RETURNING id::int`,
          [...values, id],
        )
      : await client.query<{ id: number }>(
          `INSERT INTO assistant_answers (slug, question, question_en, phrasings, related, topic, hard, status, created_by, updated_by, sort)
           SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $9, coalesce(max(sort), 0) + 10 FROM assistant_answers RETURNING id::int`,
          values,
        );
    const answer = rows[0].id;
    await client.query("DELETE FROM assistant_answer_refs WHERE answer_id = $1", [answer]);
    await client.query(
      `INSERT INTO assistant_answer_refs (answer_id, position, section, address)
       SELECT $1, r.n, r.section, r.address::extensions.ltree FROM unnest($2::text[], $3::text[]) WITH ORDINALITY AS r(section, address, n)`,
      [answer, input.refs.map((r) => r.section), input.refs.map((r) => r.address)],
    );
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
       VALUES ('assistant_answer', $1, $2, $3, $4, '', $5)`,
      [String(answer), id ? "updated" : "created", before ? JSON.stringify(before) : null, JSON.stringify(await snapshot(answer)), actor],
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

// Publishes one answer, or every one that waits for a check.
export async function publishAnswers(id: number | null, actor: string): Promise<number> {
  const { rowCount } = await db().query(
    `WITH done AS (
       UPDATE assistant_answers SET status = 'published', updated_by = $2, updated_at = now()
       WHERE status = 'review' AND ($1::bigint IS NULL OR id = $1) RETURNING id
     )
     INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
     SELECT 'assistant_answer', id::text, 'updated', '{"status": "review"}', '{"status": "published"}', '', $2 FROM done`,
    [id, actor],
  );
  return rowCount ?? 0;
}
