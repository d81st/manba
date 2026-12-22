import "server-only";
import type { AnswerStatus } from "@/modules/assistant";
import { questionsBySlug, selections } from "@/modules/assistant/server";
import { formatRefs } from "@/shared/addresses/refs";
import { db } from "@/shared/db";
import { getMessages, type Locale } from "@/shared/i18n";
import { minutesOf } from "../paths.progress";
import type { Path, PathCard, PathRecord, PathStep } from "../paths.types";

type Step = { heading: string; heading_en: string; addresses: string[] };
type Row = {
  id: number;
  slug: string;
  title: string;
  title_en: string;
  answers: string[];
  hard: boolean;
  status: AnswerStatus;
  steps: Step[];
  words: number;
};

// The words of a path are counted in the translations it shows (the first in
// the reading order), without the translator's footnotes.
async function bank(statuses: AnswerStatus[] | null): Promise<Row[]> {
  const { rows } = await db().query<Row>(
    `WITH shown AS (
       SELECT p.id, p.slug, p.title, p.title_en, p.answers, p.hard, p.status, p.sort FROM paths p
       WHERE $1::text[] IS NULL OR p.status = ANY ($1)
     ),
     places AS (
       SELECT DISTINCT s.path_id, u.address FROM path_steps s JOIN shown p ON p.id = s.path_id, unnest(s.addresses) AS u(address)
     ),
     texts_ru AS (
       SELECT DISTINCT ON (t.address) t.address, regexp_replace(t.content, '\\[\\d+\\]\\[\\[.*?\\]\\]', '', 'g') AS content
       FROM texts t JOIN text_versions v ON v.id = t.version_id AND v.language = 'ru' AND v.status = 'published'
       WHERE t.address IN (SELECT address FROM places)
       ORDER BY t.address, v.reading_order, v.created_at
     )
     SELECT p.id::int, p.slug, p.title, p.title_en, p.answers, p.hard, p.status,
            (SELECT json_agg(json_build_object('heading', s.heading, 'heading_en', s.heading_en, 'addresses', s.addresses::text[]) ORDER BY s.position)
             FROM path_steps s WHERE s.path_id = p.id) AS steps,
            (SELECT coalesce(sum(cardinality(regexp_split_to_array(trim(t.content), '\\s+'))), 0)::int
             FROM places l JOIN texts_ru t ON t.address = l.address WHERE l.path_id = p.id) AS words
     FROM shown p ORDER BY p.sort, p.id`,
    [statuses],
  );
  return rows.map((r) => ({ ...r, steps: r.steps ?? [] }));
}

const visible = (admin: boolean): AnswerStatus[] => (admin ? ["published", "review"] : ["published"]);

const cardOf = (row: Row, locale: Locale): PathCard => ({
  slug: row.slug,
  title: locale === "en" && row.title_en ? row.title_en : row.title,
  hard: row.hard,
  status: row.status,
  steps: row.steps.length,
  minutes: minutesOf(row.words),
});
const headingOf = (step: Step, locale: Locale) => (locale === "en" && step.heading_en ? step.heading_en : step.heading);

export async function listPaths(locale: Locale, admin: boolean): Promise<PathCard[]> {
  return (await bank(visible(admin))).filter((r) => r.steps.length > 0).map((r) => cardOf(r, locale));
}

// A path and one of its steps (from 1); no step — the end of the path.
export async function getPath(slug: string, number: number | null, locale: Locale, admin: boolean): Promise<{ path: Path; step: PathStep | null } | null> {
  const row = (await bank(visible(admin))).find((r) => r.slug === slug && r.steps.length > 0);
  if (!row) return null;
  const current = number === null ? null : row.steps[number - 1];
  if (current === undefined) return null;
  const [questions, sources] = await Promise.all([
    current ? [] : questionsBySlug(row.answers, locale, admin),
    current ? selections([{ refs: current.addresses.map((address) => ({ section: "direct", address })), all: true }], locale) : [],
  ]);
  return {
    path: {
      ...cardOf(row, locale),
      headings: row.steps.map((s) => headingOf(s, locale)),
      questions,
      supports: row.answers.some((a) => getMessages().assistantAnswers.supportFor.includes(a)),
    },
    step: current ? { heading: headingOf(current, locale), sources: sources[0] } : null,
  };
}

// ============ Admin ============

export async function listPathRecords(): Promise<PathRecord[]> {
  return (await bank(null)).map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    titleEn: r.title_en,
    steps: r.steps.map((s) => [s.heading, formatRefs(s.addresses), s.heading_en].join(" | ")).join("\n"),
    answers: r.answers.join(", "),
    hard: r.hard,
    status: r.status,
    minutes: minutesOf(r.words),
  }));
}
