import type { AnswerStatus, SourceSelection } from "@/modules/assistant";
import { isExternal } from "@/shared/addresses/external";

export const ORIGINS = ["quran", "hadith", "bible"] as const;
export type Origin = (typeof ORIGINS)[number];

// The origin is the address itself, so it cannot be written down wrong.
export function originOf(address: string): Origin {
  const work = address.split(".")[0];
  return work === "quran" ? "quran" : isExternal(work) ? "bible" : "hadith";
}

export type PhraseLink = { slug: string; phrase: string; hard: boolean };

// A verse of the Bible with the verses around it.
export type BiblePassage = {
  address: string;
  label: string;
  href: string;
  original: string;
  language: string;
  dir: "rtl" | "ltr";
  verses: { n: number; text: string; inside: boolean }[];
};

// The places of a phrase in the order they are shown.
export type Places = { islam: SourceSelection; bible: BiblePassage[] };

export type Phrase = PhraseLink & {
  origin: Origin;
  note: string;
  status: AnswerStatus;
  place: number; // in the list, from 1
  total: number;
  next: PhraseLink | null;
  source: Places;
  near: Places; // words like these elsewhere
  nearOrigins: Origin[];
};

// For the admin panel.
export type PhraseRecord = {
  id: number;
  slug: string;
  address: string; // written as a reader writes it
  excerpt: string;
  near: string;
  note: string;
  noteEn: string;
  hard: boolean;
  status: AnswerStatus;
  origin: Origin;
};
