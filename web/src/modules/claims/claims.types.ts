import type { AnswerSection, AnswerStatus, SourceSelection } from "@/modules/assistant";

// Where a claim stands. It is about the texts only: the site does not say
// whether what the texts teach is right.
export const VERDICTS = ["quran", "hadith", "mixed", "absent"] as const;
export type Verdict = (typeof VERDICTS)[number];

export type ClaimLink = { slug: string; claim: string };

export type Claim = ClaimLink & {
  verdict: Verdict;
  note: string;
  searched: string; // the Arabic words looked for and not found
  hard: boolean;
  status: AnswerStatus;
  topic: { title: string; href: string } | null;
  place: number; // in the list, from 1
  total: number;
  next: ClaimLink | null;
  sources: SourceSelection;
};

// For the admin panel.
export type ClaimRecord = {
  id: number;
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
  refs: Record<AnswerSection, string[]>;
};
