import "server-only";
import { db } from "@/shared/db";
import { formatRefs } from "@/shared/addresses/refs";
import { getMessages, type Locale } from "@/shared/i18n";
import { buildIndex, matchQuestion, type Phrased } from "../assistant.match";
import {
  type AnswerRecord,
  type AnswerSection,
  type AnswerStatus,
  type PreparedAnswer,
  type QuestionLink,
  type Reply,
} from "../assistant.types";
import { selections } from "./cards.queries";

type AnswerRow = {
  id: number;
  slug: string;
  question: string;
  question_en: string;
  phrasings: string[];
  related: string[];
  topic: string | null;
  hard: boolean;
  status: AnswerStatus;
};

const SITE = "site:"; // an entry about the site itself, not a prepared answer

// The questions a reader may be answered; the administrator also sees the
// ones that wait for a check.
async function bank(admin: boolean): Promise<AnswerRow[]> {
  const { rows } = await db().query<AnswerRow>(
    `SELECT id::int, slug, question, question_en, phrasings, related, topic, hard, status FROM assistant_answers
     WHERE status = ANY ($1) ORDER BY sort, id`,
    [admin ? ["published", "review"] : ["published"]],
  );
  return rows;
}

const link = (row: AnswerRow, locale: Locale): QuestionLink => ({
  slug: row.slug,
  question: locale === "en" && row.question_en ? row.question_en : row.question,
});

// What the assistant understood of the question. "after" is the question it
// answered just before.
export async function reply(question: string, after: string | undefined, locale: Locale, admin: boolean): Promise<Reply> {
  const rows = await bank(admin);
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const about = getMessages().assistantAnswers.site;
  const phrased: Phrased[] = [
    ...rows.map((r) => ({ slug: r.slug, related: r.related, phrases: [r.question, r.question_en, ...r.phrasings].filter(Boolean) })),
    ...about.map((s, i) => ({ slug: `${SITE}${i}`, phrases: s.phrases })),
  ];
  const match = matchQuestion(buildIndex(phrased), question, after);
  const known = match.answers.flatMap((slug) => bySlug.get(slug) ?? []);
  return {
    answers: await prepare(known, match.rest, bySlug, locale),
    site: match.answers.filter((s) => s.startsWith(SITE)).map((s) => Number(s.slice(SITE.length))),
    maybe: match.maybe.flatMap((slug) => bySlug.get(slug) ?? []).map((r) => link(r, locale)),
  };
}

async function prepare(rows: AnswerRow[], rest: string[], bySlug: Map<string, AnswerRow>, locale: Locale): Promise<PreparedAnswer[]> {
  if (rows.length === 0) return [];
  const [refs, topics] = await Promise.all([
    db().query<{ answer: number; section: AnswerSection; address: string }>(
      `SELECT answer_id::int AS answer, section, address::text FROM assistant_answer_refs WHERE answer_id = ANY ($1)
       ORDER BY array_position(ARRAY['direct', 'limits', 'context'], section), position`,
      [rows.map((r) => r.id)],
    ),
    db().query<{ slug: string; title: string }>(
      `SELECT DISTINCT ON (t.slug) t.slug, x.title FROM topics t JOIN topic_texts x ON x.topic_id = t.id
       WHERE t.status = 'published' AND t.slug = ANY ($1) ORDER BY t.slug, x.locale = $2 DESC`,
      [rows.flatMap((r) => r.topic ?? []), locale],
    ),
  ]);
  const cards = await selections(
    rows.map((row) => ({ refs: refs.rows.filter((r) => r.answer === row.id), words: rest })),
    locale,
  );
  return rows.map((row, i) => {
    const topic = topics.rows.find((t) => t.slug === row.topic);
    return {
      ...link(row, locale),
      ...cards[i],
      hard: row.hard,
      status: row.status,
      topic: topic ? { title: topic.title, href: `/topics/${topic.slug}` } : null,
      related: row.related.flatMap((slug) => bySlug.get(slug) ?? []).map((r) => link(r, locale)),
    };
  });
}

// Questions to offer before anything is asked: the published ones, in the
// order of the list, or a part of them that changes from day to day.
export async function offeredQuestions(locale: Locale, count: number): Promise<QuestionLink[]> {
  const rows = await bank(false);
  if (rows.length <= count) return rows.map((r) => link(r, locale));
  const day = Math.floor(Date.now() / 86_400_000);
  const step = Math.max(1, Math.floor(rows.length / count));
  return Array.from({ length: count }, (_, i) => link(rows[(day + i * step) % rows.length], locale));
}

export async function publishedQuestions(locale: Locale) {
  return (await bank(false)).map((r) => link(r, locale));
}

// These questions in this order, those a reader may open.
export async function questionsBySlug(slugs: string[], locale: Locale, admin: boolean): Promise<QuestionLink[]> {
  if (slugs.length === 0) return [];
  const rows = await bank(admin);
  return slugs.flatMap((slug) => rows.filter((r) => r.slug === slug)).map((r) => link(r, locale));
}

// ============ Admin ============

export async function listAnswers(): Promise<AnswerRecord[]> {
  const { rows } = await db().query<AnswerRow & { refs: { section: AnswerSection; address: string }[] | null }>(
    `SELECT a.id::int, a.slug, a.question, a.question_en, a.phrasings, a.related, a.topic, a.hard, a.status,
            (SELECT json_agg(json_build_object('section', r.section, 'address', r.address::text) ORDER BY r.position)
             FROM assistant_answer_refs r WHERE r.answer_id = a.id) AS refs
     FROM assistant_answers a ORDER BY a.sort, a.id`,
  );
  return rows.map(({ refs, question_en, topic, ...row }) => {
    const of = (section: AnswerSection) => (refs ?? []).filter((r) => r.section === section).map((r) => r.address);
    return { ...row, questionEn: question_en, topic: topic ?? "", refs: { direct: of("direct"), limits: of("limits"), context: of("context") } };
  });
}

export const refsText = (record: AnswerRecord, section: AnswerSection) => formatRefs(record.refs[section]);
