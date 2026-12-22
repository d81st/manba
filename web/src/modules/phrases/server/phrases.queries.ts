import "server-only";
import type { AnswerStatus } from "@/modules/assistant";
import { selections } from "@/modules/assistant/server";
import { EXTERNAL_WORKS, externalHref, externalLabel, isExternal } from "@/shared/addresses/external";
import { formatRefs } from "@/shared/addresses/refs";
import { db } from "@/shared/db";
import type { Locale } from "@/shared/i18n";
import { type BiblePassage, originOf, type Phrase, type PhraseLink, type PhraseRecord, type Places } from "../phrases.types";

type Row = {
  id: number;
  slug: string;
  address: string;
  excerpt: string;
  near: string[];
  note: string;
  note_en: string;
  hard: boolean;
  status: AnswerStatus;
};

const COLUMNS = "id::int, slug, address::text, excerpt, near, note, note_en, hard, status";
const external = (address: string) => isExternal(address.split(".")[0]);
const link = (row: Row): PhraseLink => ({ slug: row.slug, phrase: row.excerpt, hard: row.hard });

// The administrator also sees the phrases that wait for a check.
async function bank(admin: boolean): Promise<Row[]> {
  const { rows } = await db().query<Row>(`SELECT ${COLUMNS} FROM phrases WHERE status = ANY ($1) ORDER BY sort, id`, [
    admin ? ["published", "review"] : ["published"],
  ]);
  return rows;
}

export async function listPhrases(admin: boolean): Promise<PhraseLink[]> {
  return (await bank(admin)).map(link);
}

export async function getPhrase(slug: string, locale: Locale, admin: boolean): Promise<Phrase | null> {
  const rows = await bank(admin);
  const index = rows.findIndex((r) => r.slug === slug);
  if (index < 0) return null;
  const row = rows[index];
  const [source, near] = await Promise.all([places([row.address], locale), places(row.near, locale)]);
  return {
    ...link(row),
    origin: originOf(row.address),
    note: locale === "en" && row.note_en ? row.note_en : row.note,
    status: row.status,
    place: index + 1,
    total: rows.length,
    next: rows.length > 1 ? link(rows[(index + 1) % rows.length]) : null,
    source,
    near,
    nearOrigins: [...new Set(row.near.map(originOf))],
  };
}

async function places(addresses: string[], locale: Locale): Promise<Places> {
  const [[islam], bible] = await Promise.all([
    selections([{ refs: addresses.filter((a) => !external(a)).map((address) => ({ section: "direct", address })) }], locale),
    biblePassages(addresses.filter(external)),
  ]);
  return { islam, bible };
}

const AROUND = 2; // verses on each side

async function biblePassages(addresses: string[]): Promise<BiblePassage[]> {
  if (addresses.length === 0) return [];
  const wanted = addresses.flatMap((address) => {
    const [work, book, chapter, verse] = address.split(".");
    const from = Math.max(1, Number(verse) - AROUND);
    return Array.from({ length: Number(verse) + AROUND - from + 1 }, (_, i) => `${work}.${book}.${chapter}.${from + i}`);
  });
  const { rows } = await db().query<{ address: string; kind: string; content: string }>(
    `SELECT t.address::text, v.kind, t.content FROM texts t
     JOIN text_versions v ON v.id = t.version_id AND v.is_primary AND v.status = 'published'
     WHERE t.address = ANY ($1::extensions.ltree[])`,
    [[...new Set(wanted)]],
  );
  const text = (address: string, kind: string) => rows.find((r) => r.address === address && r.kind === kind)?.content ?? "";
  return addresses.flatMap((address) => {
    const work = address.split(".")[0];
    if (!isExternal(work) || !text(address, "translation")) return [];
    const chapter = address.split(".").slice(0, 3).join(".");
    const verse = Number(address.split(".")[3]);
    return [
      {
        address,
        label: externalLabel(address),
        href: externalHref(address),
        original: text(address, "original"),
        language: EXTERNAL_WORKS[work].language,
        dir: EXTERNAL_WORKS[work].dir,
        verses: Array.from({ length: AROUND * 2 + 1 }, (_, i) => verse - AROUND + i).flatMap((n) => {
          const translation = text(`${chapter}.${n}`, "translation");
          return translation ? [{ n, text: translation, inside: n === verse }] : [];
        }),
      },
    ];
  });
}

// ============ Admin ============

const written = (addresses: string[]) => addresses.map((a) => (external(a) ? externalLabel(a) : formatRefs([a]))).join(", ");

export async function listPhraseRecords(): Promise<PhraseRecord[]> {
  const { rows } = await db().query<Row>(`SELECT ${COLUMNS} FROM phrases ORDER BY sort, id`);
  return rows.map(({ note_en, near, address, ...row }) => ({
    ...row,
    address: written([address]),
    near: written(near),
    noteEn: note_en,
    origin: originOf(address),
  }));
}
