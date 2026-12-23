// The translations of one translator from one source: what they cover.
export type TranslationSource = {
  name: string; // the translator or the publisher
  title: string; // the source as it is cited
  url: string;
  license: string;
  language: string;
  works: { title: string; texts: number }[];
};

export type TranslationSources = {
  published: TranslationSource[];
  working: Record<"ru" | "en", { works: { title: string; texts: number }[]; quotes: number }>;
};
