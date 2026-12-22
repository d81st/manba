// The form of a claim in the admin panel (migration 121).
import { ANSWER_SECTIONS, ANSWER_STATUSES, type AnswerSection, type AnswerStatus } from "@/modules/assistant";
import { parseRefs } from "@/shared/addresses/refs";
import { type Verdict, VERDICTS } from "./claims.types";

export type ClaimInput = {
  slug: string;
  claim: string;
  claimEn: string;
  verdict: Verdict;
  note: string;
  noteEn: string;
  searched: string;
  topic: string;
  hard: boolean;
  status: AnswerStatus;
  refs: { section: AnswerSection; address: string }[];
};

type Raw = Record<Exclude<keyof ClaimInput, "hard" | "refs"> | AnswerSection, string> & { hard: boolean };

const SLUG = /^[a-z][a-z0-9-]{0,60}$/;

// "problem" is the code of the first mistake, for the message above the form.
export function checkClaimInput(raw: Raw): { input: ClaimInput; problem?: string } {
  const refs: ClaimInput["refs"] = [];
  let badRefs = false;
  for (const section of ANSWER_SECTIONS) {
    const parsed = parseRefs(raw[section]);
    if (parsed.invalid.length) badRefs = true;
    for (const address of parsed.addresses) if (!refs.some((r) => r.address === address)) refs.push({ section, address });
  }
  const status = ANSWER_STATUSES.find((s) => s === raw.status);
  const verdict = VERDICTS.find((v) => v === raw.verdict);
  const input: ClaimInput = {
    slug: raw.slug.trim().toLowerCase(),
    claim: raw.claim.trim().slice(0, 200),
    claimEn: raw.claimEn.trim().slice(0, 200),
    verdict: verdict ?? "mixed",
    note: raw.note.trim().slice(0, 600),
    noteEn: raw.noteEn.trim().slice(0, 600),
    searched: raw.searched.trim().slice(0, 200),
    topic: raw.topic.trim(),
    hard: raw.hard,
    status: status ?? "draft",
    refs,
  };
  // A verdict stands on a text; "not found" stands on the words looked for.
  const grounded = verdict === "absent" ? input.searched !== "" : refs.some((r) => r.section === "direct");
  const problem = !SLUG.test(input.slug)
    ? "slug"
    : !input.claim
      ? "claim"
      : badRefs
        ? "refs"
        : !status || !verdict || (input.topic && !SLUG.test(input.topic))
          ? "invalid"
          : !grounded && (verdict === "absent" || input.status !== "draft")
            ? verdict === "absent" ? "searched" : "refs"
            : undefined;
  return { input, problem };
}
