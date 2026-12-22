import type { HadithTranslationText } from "@/modules/hadith";
import type { Analysis } from "./assistant.analysis";

// One subject of the question: its words to search for in Arabic, and the stems
// of its Russian or English words ("plain") for the translations and the pages.
export type Concept = { label: string; ar: string[]; plain: string[]; from: string[] };

export type SourceHit = {
  address: string;
  label: string; // "2:255", "аль-Бухари 1"
  title: string; // sura or collection
  href: string;
  text: string;
  translation: string | null; // of an ayah, with its markup
  translationLanguage: string | null;
  translator: string | null; // of the ayah's translation
  hadithTranslation: HadithTranslationText | null;
  level: number | null; // authority: 1 — the Quran
  canon: string; // common, sunni, shia, external: whose collection it is
  concepts: number[]; // indexes of the concepts it matches
};

export type PageHit = { kind: "term" | "topic" | "history" | "sira" | "quiz"; title: string; href: string; hint: string; concepts: number[] };

// A book of the library where a word of the question stands: how many of its
// fragments have it and the way to the search in that book.
export type BookCount = { work: string; title: string; count: number; href: string; concept: number };

export type GraphEdge = { from: string; to: string };

export type AssistantResult = {
  analysis: Analysis;
  concepts: Concept[];
  quran: SourceHit[];
  hadith: SourceHit[];
  pages: PageHit[];
  edges: GraphEdge[]; // between pages (term:slug, topic:slug) and sources (address)
};

export type Synonym = { id: number; phrase: string; forms: string[]; note: string };

// ============ Prepared answers (migration 118) ============

export const ANSWER_SECTIONS = ["direct", "limits", "context"] as const;
export type AnswerSection = (typeof ANSWER_SECTIONS)[number];
export const ANSWER_STATUSES = ["draft", "review", "published", "retired"] as const;
export type AnswerStatus = (typeof ANSWER_STATUSES)[number];

// One source of an answer, or several ayahs in a row.
export type AnswerCard = { section: AnswerSection; label: string; hits: SourceHit[] };
export type AnswerCounts = { quran: number; hadith: number; sunni: number; shia: number };
export type AroundAyah = { address: string; label: string; text: string; inside: boolean };
export type QuestionLink = { slug: string; question: string };

// Sources as cards: a few at once, the rest behind a button.
export type SourceSelection = {
  counts: AnswerCounts;
  leads: (AnswerCard & { around: AroundAyah[] })[];
  more: AnswerCard[];
  focused: boolean; // the cards with the added words of the question go first
};

export type PreparedAnswer = QuestionLink & SourceSelection & {
  hard: boolean;
  status: AnswerStatus;
  topic: { title: string; href: string } | null;
  related: QuestionLink[];
};

// What the assistant understood: prepared answers, words about the site
// itself (indexes in the messages), or near questions to choose from.
export type Reply = { answers: PreparedAnswer[]; site: number[]; maybe: QuestionLink[] };

// For the admin panel.
export type AnswerRecord = {
  id: number;
  slug: string;
  question: string;
  questionEn: string;
  phrasings: string[];
  related: string[];
  topic: string;
  hard: boolean;
  status: AnswerStatus;
  refs: Record<AnswerSection, string[]>;
};
