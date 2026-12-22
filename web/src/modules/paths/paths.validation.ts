// The form of a path in the admin panel (migration 123).
import { ANSWER_STATUSES, type AnswerStatus } from "@/modules/assistant";
import { parseRefs } from "@/shared/addresses/refs";

export const MAX_STEPS = 9;

export type PathInput = {
  slug: string;
  title: string;
  titleEn: string;
  steps: { heading: string; headingEn: string; addresses: string[] }[];
  answers: string[];
  hard: boolean;
  status: AnswerStatus;
};

type Raw = Record<"slug" | "title" | "titleEn" | "steps" | "answers" | "status", string> & { hard: boolean };

const SLUG = /^[a-z][a-z0-9-]{0,60}$/;

// One step per line: "Heading | 3:45, Бухари 3 | English heading".
export function parseSteps(text: string): PathInput["steps"] | null {
  const steps: PathInput["steps"] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [heading = "", refs = "", headingEn = ""] = line.split("|").map((s) => s.trim());
    const { addresses, invalid } = parseRefs(refs);
    if (!heading || invalid.length || addresses.length === 0) return null;
    steps.push({ heading: heading.slice(0, 120), headingEn: headingEn.slice(0, 120), addresses });
  }
  return steps;
}

export function checkPathInput(raw: Raw): { input: PathInput; problem?: string } {
  const steps = parseSteps(raw.steps);
  const status = ANSWER_STATUSES.find((s) => s === raw.status);
  const input: PathInput = {
    slug: raw.slug.trim().toLowerCase(),
    title: raw.title.trim().slice(0, 120),
    titleEn: raw.titleEn.trim().slice(0, 120),
    steps: steps ?? [],
    answers: raw.answers.split(/[\s,;]+/).filter((s) => SLUG.test(s)).slice(0, 6),
    hard: raw.hard,
    status: status ?? "draft",
  };
  const problem = !SLUG.test(input.slug)
    ? "slug"
    : !input.title
      ? "title"
      : !steps || steps.length === 0 || steps.length > MAX_STEPS
        ? "steps"
        : !status
          ? "invalid"
          : undefined;
  return { input, problem };
}
