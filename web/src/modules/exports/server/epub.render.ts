import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { epubFiles, type EpubLabels } from "../epub.book";
import type { Block, DocumentMeta } from "../export.types";
import { writeZip, type ZipEntry } from "./zip.write";

// The Arabic font goes with the book (OFL): a reading device may have none,
// or one without the marks of the Quran.
const FONT = join(process.cwd(), "node_modules/@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2");

// One book keeps one identifier: a newer build replaces the older in a library.
function identifier(name: string): string {
  const h = createHash("sha256").update(`manba:${name}`).digest("hex");
  return `urn:uuid:${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export async function renderEpub(name: string, blocks: Block[], meta: DocumentMeta, locale: string, labels: EpubLabels): Promise<Buffer> {
  const modified = `${new Date().toISOString().slice(0, 19)}Z`;
  const files = epubFiles(blocks, { ...meta, id: identifier(name), locale, modified }, labels);
  const font = await readFile(FONT);
  function* entries(): Generator<ZipEntry> {
    // The format wants this one first and not compressed.
    yield { path: "mimetype", data: Buffer.from("application/epub+zip"), stored: true };
    for (const { path, text } of files) yield { path, data: Buffer.from(text, "utf8") };
    yield { path: "book/fonts/amiri-quran.woff2", data: font, stored: true };
  }
  return writeZip(entries());
}
