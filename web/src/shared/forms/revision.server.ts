import "server-only";
import { createHash } from "node:crypto";
import type pg from "pg";
import { db } from "@/shared/db";
import type { SaveConflict } from "./revision";

// Every save of the admin panel writes to the journal, so the revision of a
// record is its last entry there. No column and no migration is needed.
export type EditedEntity =
  | "topic" | "topic_sira_events" | "topic_places" | "topic_version_point" | "position_side"
  | "term" | "sira_event" | "sira_person" | "place" | "history_event" | "quiz_question"
  | "parallel" | "video" | "finding" | "claim" | "phrase" | "path" | "assistant_answer" | "assistant_synonym";

const SAVES = "('created', 'updated', 'deleted')"; // not the marks of a check
// Links kept in both directions change with a save of the other record too.
const LINKS: Partial<Record<EditedEntity, string>> = {
  topic: "SELECT string_agg(related_id::text, ',' ORDER BY related_id) AS links FROM topic_relations WHERE topic_id = $1",
  term: "SELECT string_agg(related_id || ' ' || kind, ',' ORDER BY related_id, kind) AS links FROM term_relations WHERE term_id = $1",
  sira_person: "SELECT string_agg(id::text, ',' ORDER BY id) AS links FROM sira_relations WHERE a = $1 OR b = $1",
};

type Reader = Pick<pg.PoolClient, "query">;

async function read(client: Reader, entity: EditedEntity, id: number): Promise<SaveConflict> {
  const last = (
    await client.query<{ id: string; actor: string; created_at: Date }>(
      // "l.id": a bare "id" here would be the text of the first column, and "99" > "825".
      `SELECT l.id::text, l.actor, l.created_at FROM change_log l
       WHERE l.entity = $1 AND l.entity_id = $2 AND l.action IN ${SAVES} ORDER BY l.id DESC LIMIT 1`,
      [entity, String(id)],
    )
  ).rows[0];
  let revision = last?.id ?? "0";
  const links = LINKS[entity];
  if (links) {
    const text = (await client.query<{ links: string | null }>(links, [id])).rows[0]?.links;
    if (text) revision += `.${createHash("sha256").update(text).digest("hex").slice(0, 12)}`;
  }
  return { revision, by: last?.actor ?? "", at: last ? last.created_at.toISOString() : "" };
}

// For a page that opens a record for editing.
export const revisionOf = async (entity: EditedEntity, id: number) => (await read(db(), entity, id)).revision;

// For a page that lists many records with a form each.
export async function revisionsOf(entity: Exclude<EditedEntity, "topic" | "term" | "sira_person">): Promise<Record<string, string>> {
  const { rows } = await db().query<{ entity_id: string; id: string }>(
    `SELECT entity_id, max(id)::text AS id FROM change_log WHERE entity = $1 AND action IN ${SAVES} GROUP BY entity_id`,
    [entity],
  );
  return Object.fromEntries(rows.map((r) => [r.entity_id, r.id]));
}

// Inside the transaction of a save, before anything is read or written: waits
// for another save of the same record and compares. "base" is null only for
// saves nobody typed (publishing with a button).
export async function conflictOf(client: Reader, entity: EditedEntity, id: number | null, base: string | null): Promise<SaveConflict | null> {
  if (!id || base === null) return null;
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`${entity}:${id}`]);
  const now = await read(client, entity, id);
  return now.revision === base ? null : now;
}

// Inside the transaction, after the journal entry: what the form keeps for its next save.
export const revisionIn = async (client: Reader, entity: EditedEntity, id: number) => (await read(client, entity, id)).revision;
