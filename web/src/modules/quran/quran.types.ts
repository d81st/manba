export type SuraSummary = {
  number: number;
  names: { ar: string; translit: string; en: string };
  ayahs: number;
  revelationPlace: string | null; // traditional classification
};

export type Segment = {
  address: string;
  level: "ayah" | "basmala";
  number: number;
  text: string;
  translations: Record<string, string>; // version id -> the translation, with its markup
};

export type Attribution = { title: string; url: string; license: string; version: string };

// A translation of an ayah for a list of the other sections, with its
// markup; "source": where it is published and its version.
export type AyahTranslation = { language: "ru" | "en"; content: string; by: string; source: string };

// An ayah as the other sections list it.
export type ListedAyah = {
  address: string;
  sura: number;
  ayah: number;
  suraName: string;
  text: string;
  translation: AyahTranslation | null;
  others: AyahTranslation[]; // the other translations of that language
};

export type TranslationInfo = Attribution & {
  id: string;
  key: string; // the same for every version of this translation
  language: string;
  name: string; // the translator
  versionTitle: string;
  verification: string;
};

export type Sura = SuraSummary & {
  segments: Segment[];
  attribution: Attribution | null;
  translations: TranslationInfo[]; // in their reading order
};

export type SearchHit = {
  address: string;
  sura: number;
  ayah: number;
  suraName: string;
  text: string; // primary version (Uthmani)
  alt: string | null; // the same ayah in standard spelling, if loaded
  translation: string | null; // with its markup
  translationLanguage: string | null;
  translator: string | null;
};

export type SearchResult = { hits: SearchHit[]; total: number };

export type MapSura = {
  number: number;
  name: string; // transliteration
  ar: string;
  place: string | null; // traditional classification
  order: number | null; // traditional order of revelation
  words: number[]; // words per ayah in the Uthmani text (pause marks excluded)
  juz: number[]; // juz of each ayah
};
