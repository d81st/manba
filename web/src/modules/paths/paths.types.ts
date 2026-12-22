import type { AnswerStatus, QuestionLink, SourceSelection } from "@/modules/assistant";

export type PathCard = { slug: string; title: string; hard: boolean; status: AnswerStatus; steps: number; minutes: number };

export type PathStep = { heading: string; sources: SourceSelection };

export type Path = PathCard & {
  headings: string[]; // of all the steps, in order
  questions: QuestionLink[]; // offered at the end
  supports: boolean; // for a reader in trouble: where to find help
};

// For the admin panel.
export type PathRecord = {
  id: number;
  slug: string;
  title: string;
  titleEn: string;
  steps: string; // one step per line: "Heading | addresses | English heading"
  answers: string;
  hard: boolean;
  status: AnswerStatus;
  minutes: number;
};
