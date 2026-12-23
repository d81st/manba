import type { QuoteRow } from "@/modules/translations";
import type { ListedAyah } from "@/modules/quran";
import type { TopicInput } from "./topic.validation";
import type { Passage } from "./topic.passages";
import type { InputProblem } from "@/shared/forms/input";
import type { SiraEvent, SiraPlace } from "@/modules/sira";
import type { HadithRef } from "@/modules/hadith";

// A side whose positions a topic shows (Sunni, Shia, researchers…).
export type Side = {
  id: number;
  slug: string;
  title: string;
  position: number;
  used: number;
};

// A topic in lists: the admin table, the public list, section pages.
export type TopicSummary = {
  id: number;
  slug: string;
  category: string;
  status: string;
  title: string;
  question: string;
  updatedAt: string;
  updatedBy: string;
  place: string | null; // the place on the map (cities)
};

export type TopicForEdit = TopicInput & { id: number };

export type SaveResult = { id?: number; problems: InputProblem[] };

// ---- The public topic page ----

export type TopicAyah = ListedAyah;

export type MainPassage = Passage & {
  ayahs: TopicAyah[];
  before: TopicAyah[];
  after: TopicAyah[];
};

export type PublicPosition = {
  side: string;
  holder: string;
  recognition: string;
  text: string;
  sourceNote: string;
  refs: TopicAyah[];
  hadiths: HadithRef[];
  // Arabic quotations of the text -> the page of the fragment each was found in.
  quotes: QuoteLinks;
  // The Russian of some of them stands in the text, after each (working translation).
  quotesTranslated: boolean;
  // All of them in Arabic, Russian and English.
  quoteRows: QuoteRow[];
};

export type QuoteLinks = Record<string, string>;

// «Версии рядом»: where the reports disagree, a row per point and a column per
// position; a cell is a quotation of that position with its place, or null
// where the source says nothing on the point.
export type VersionCell = { quote: string; href: string; ref: string };
export type TopicVersions = {
  columns: { holder: string; anchor: string }[];
  rows: { label: string; cells: (VersionCell | null)[] }[];
};

// «Опора»: facts on what a topic stands on (decision of the author
// 08.12.2026, instead of a «refutability» score, which would be a verdict).
export type TopicSupport = {
  books: number;
  byCanon: Record<"common" | "sunni" | "shia" | "external", number>;
  sides: { title: string; present: boolean }[];
  quotesFound: number;
  quotesTotal: number;
  checkedBy: string;
};

export type PublicTopic = TopicSummary & {
  support: TopicSupport;
  circumstances: string;
  circumstancesNote: string;
  main: MainPassage[];
  mainHadiths: HadithRef[];
  circumstancesRefs: TopicAyah[];
  circumstancesHadiths: HadithRef[];
  circumstancesQuotes: QuoteLinks;
  circumstancesTranslated: boolean;
  circumstancesQuoteRows: QuoteRow[];
  versions: TopicVersions | null;
  // Events of the Prophet's life the topic is about (topic_sira_events), with their dates.
  events: SiraEvent[];
  // Places the topic names (topic_places), with their points from the gazetteer.
  places: SiraPlace[];
  relatedRefs: TopicAyah[];
  relatedHadiths: HadithRef[];
  // Grouped by side in the order of the sides list.
  sides: { title: string; positions: PublicPosition[] }[];
  terms: { slug: string; translation: string }[];
  related: { slug: string; title: string }[];
};

// The city a topic is about, with the published events of the Prophet's life there.
export type TopicPlace = { place: SiraPlace; events: SiraEvent[] };
