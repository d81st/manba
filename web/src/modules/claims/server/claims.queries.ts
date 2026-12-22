import "server-only";
import { type AnswerSection, type AnswerStatus } from "@/modules/assistant";
import { selections } from "@/modules/assistant/server";
import { formatRefs } from "@/shared/addresses/refs";
import { db } from "@/shared/db";
import type { Locale } from "@/shared/i18n";
import type { Claim, ClaimLink, ClaimRecord, Verdict } from "../claims.types";

type Row = {
  id: number;
  slug: string;
  claim: string;
  claim_en: string;
  verdict: Verdict;
  note: string;
  note_en: string;
  searched: string;
  topic: string | null;
  hard: boolean;
  status: AnswerStatus;
};

const COLUMNS = "id::int, slug, claim, claim_en, verdict, note, note_en, searched, topic, hard, status";

// The administrator also sees the claims that wait for a check.
async function bank(admin: boolean): Promise<Row[]> {
  const { rows } = await db().query<Row>(`SELECT ${COLUMNS} FROM claims WHERE status = ANY ($1) ORDER BY sort, id`, [
    admin ? ["published", "review"] : ["published"],
  ]);
  return rows;
}

const link = (row: Row, locale: Locale): ClaimLink => ({ slug: row.slug, claim: locale === "en" && row.claim_en ? row.claim_en : row.claim });

export async function listClaims(locale: Locale, admin: boolean): Promise<(ClaimLink & { verdict: Verdict })[]> {
  return (await bank(admin)).map((r) => ({ ...link(r, locale), verdict: r.verdict }));
}

// The published claim of this day, for the home page.
export async function claimOfTheDay(locale: Locale): Promise<ClaimLink | null> {
  const rows = await bank(false);
  return rows.length ? link(rows[Math.floor(Date.now() / 86_400_000) % rows.length], locale) : null;
}

export async function getClaim(slug: string, locale: Locale, admin: boolean): Promise<Claim | null> {
  const rows = await bank(admin);
  const index = rows.findIndex((r) => r.slug === slug);
  if (index < 0) return null;
  const row = rows[index];
  const [refs, topic] = await Promise.all([
    db().query<{ section: AnswerSection; address: string }>(
      `SELECT section, address::text FROM claim_refs WHERE claim_id = $1
       ORDER BY array_position(ARRAY['direct', 'limits', 'context'], section), position`,
      [row.id],
    ),
    db().query<{ slug: string; title: string }>(
      `SELECT t.slug, x.title FROM topics t JOIN topic_texts x ON x.topic_id = t.id
       WHERE t.status = 'published' AND t.slug = $1 ORDER BY x.locale = $2 DESC LIMIT 1`,
      [row.topic, locale],
    ),
  ]);
  const [sources] = await selections([{ refs: refs.rows }], locale);
  const [found] = topic.rows;
  return {
    ...link(row, locale),
    verdict: row.verdict,
    note: locale === "en" && row.note_en ? row.note_en : row.note,
    searched: row.searched,
    hard: row.hard,
    status: row.status,
    topic: found ? { title: found.title, href: `/topics/${found.slug}` } : null,
    place: index + 1,
    total: rows.length,
    next: rows.length > 1 ? link(rows[(index + 1) % rows.length], locale) : null,
    sources,
  };
}

// ============ Admin ============

export async function listClaimRecords(): Promise<ClaimRecord[]> {
  const { rows } = await db().query<Row & { refs: { section: AnswerSection; address: string }[] | null }>(
    `SELECT ${COLUMNS},
            (SELECT json_agg(json_build_object('section', r.section, 'address', r.address::text) ORDER BY r.position)
             FROM claim_refs r WHERE r.claim_id = c.id) AS refs
     FROM claims c ORDER BY sort, id`,
  );
  return rows.map(({ refs, claim_en, note_en, topic, ...row }) => {
    const of = (section: AnswerSection) => (refs ?? []).filter((r) => r.section === section).map((r) => r.address);
    return { ...row, claimEn: claim_en, noteEn: note_en, topic: topic ?? "", refs: { direct: of("direct"), limits: of("limits"), context: of("context") } };
  });
}

export const claimRefsText = (record: ClaimRecord, section: AnswerSection) => formatRefs(record.refs[section]);
