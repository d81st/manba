// The form of a prepared answer in the admin panel (migration 118).
import { parseRefs } from "@/shared/addresses/refs";
import { ANSWER_SECTIONS, ANSWER_STATUSES, type AnswerSection, type AnswerStatus } from "./assistant.types";

export type AnswerInput = {
  slug: string;
  question: string;
  questionEn: string;
  phrasings: string[];
  related: string[];
  topic: string;
  hard: boolean;
  status: AnswerStatus;
  refs: { section: AnswerSection; address: string }[];
};

type Raw = Record<Exclude<keyof AnswerInput, "hard" | "refs"> | AnswerSection, string> & { hard: boolean };

const SLUG = /^[a-z][a-z0-9-]{0,60}$/;
const lines = (text: string, max: number) => [...new Set(text.split(/[\n;]+/).map((s) => s.trim().slice(0, 200)).filter(Boolean))].slice(0, max);

// "problem" is the code of the first mistake, for the message above the form.
export function checkAnswerInput(raw: Raw): { input: AnswerInput; problem?: string } {
  const refs: AnswerInput["refs"] = [];
  let badRefs = false;
  for (const section of ANSWER_SECTIONS) {
    const parsed = parseRefs(raw[section]);
    if (parsed.invalid.length) badRefs = true;
    for (const address of parsed.addresses) if (!refs.some((r) => r.address === address)) refs.push({ section, address });
  }
  const status = ANSWER_STATUSES.find((s) => s === raw.status);
  const input: AnswerInput = {
    slug: raw.slug.trim().toLowerCase(),
    question: raw.question.trim().slice(0, 200),
    questionEn: raw.questionEn.trim().slice(0, 200),
    phrasings: lines(raw.phrasings, 80),
    related: raw.related.split(/[\s,;]+/).filter((s) => SLUG.test(s)).slice(0, 8),
    topic: raw.topic.trim(),
    hard: raw.hard,
    status: status ?? "draft",
    refs,
  };
  const problem = !SLUG.test(input.slug)
    ? "slug"
    : !input.question
      ? "question"
      : badRefs || (input.status !== "draft" && refs.length === 0)
        ? "refs"
        : !status || (input.topic && !SLUG.test(input.topic))
          ? "invalid"
          : undefined;
  return { input, problem };
}
