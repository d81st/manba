import "server-only";
import { db } from "@/shared/db";
import type { PdfInfo } from "../export.types";

// Ready PDF files (migration 115), printed by GitHub Actions. A file is given
// out only while everything it shows is published: when a topic or a term is
// taken back, the files with it disappear at once, not at the next printing.
// scripts/print-pdf.mjs lists the parts of a file with the same names.
const PUBLISHED_PARTS = `
  SELECT 'topic:' || slug FROM topics WHERE status = 'published'
  UNION ALL SELECT 'term:' || slug FROM terms WHERE status = 'published'
  UNION ALL SELECT 'parallel:' || slug FROM parallels WHERE status = 'published'
  UNION ALL SELECT 'sira:' || slug FROM sira_events WHERE status = 'published'
  UNION ALL SELECT 'person:' || slug FROM sira_people WHERE status = 'published'
  UNION ALL SELECT 'history:' || slug FROM history_events WHERE status = 'published'`;

const PIECE = 1024 * 1024;
// The standby database has no such table: the site works there without PDFs.
const NO_TABLE = ["42P01", "3F000"];

export async function getPdfInfo(name: string): Promise<PdfInfo | null> {
  try {
    const { rows } = await db().query<PdfInfo>(
      `SELECT f.name, f.size, f.stamp, f.built_at AS "builtAt" FROM files.pdf f
       WHERE f.name = $1 AND f.parts <@ ARRAY(${PUBLISHED_PARTS})`,
      [name],
    );
    return rows[0] ?? null;
  } catch (error) {
    if (NO_TABLE.includes((error as { code?: string }).code ?? "")) return null;
    throw error;
  }
}

// The file piece by piece: the whole encyclopedia is many megabytes, and the
// server has little memory. The stamp keeps the pieces to one printing.
export function pdfStream({ name, stamp, size }: PdfInfo): ReadableStream<Uint8Array> {
  let at = 0;
  return new ReadableStream({
    async pull(controller) {
      const { rows } = await db().query<{ piece: Buffer }>(
        "SELECT substring(content FROM $3 FOR $4) AS piece FROM files.pdf WHERE name = $1 AND stamp = $2",
        [name, stamp, at + 1, PIECE],
      );
      if (!rows[0]?.piece.length) throw new Error(`${name} was replaced while it was read`);
      controller.enqueue(new Uint8Array(rows[0].piece));
      at += rows[0].piece.length;
      if (at >= size) controller.close();
    },
  });
}

export async function pdfResponse(name: string): Promise<Response> {
  const info = await getPdfInfo(name);
  if (!info) return new Response("Not found", { status: 404 });
  return new Response(pdfStream(info), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${info.name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
