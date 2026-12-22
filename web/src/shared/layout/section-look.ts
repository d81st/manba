import type { MotifName } from "@/shared/ui/motif";

// The look of each section: its drawing, its color (one per group of the left
// panel, app/globals.css) and its name in Arabic, shown as an ornament.
export type SectionLook = { motif: MotifName; tint: "sources" | "encyclopedia" | "overview" | "work"; word: string };

export const LOOKS = {
  quran: { motif: "khatam", tint: "sources", word: "القرآن" },
  hadith: { motif: "shelf", tint: "sources", word: "الحديث" },
  library: { motif: "shelf", tint: "sources", word: "المكتبة" },
  quranText: { motif: "leaves", tint: "sources", word: "المصحف" },
  translations: { motif: "leaves", tint: "sources", word: "الترجمات" },
  external: { motif: "threads", tint: "encyclopedia", word: "الكتب" },
  topics: { motif: "voices", tint: "encyclopedia", word: "المسائل" },
  glossary: { motif: "nuqta", tint: "encyclopedia", word: "المعجم" },
  sira: { motif: "road", tint: "encyclopedia", word: "السيرة" },
  cities: { motif: "arches", tint: "encyclopedia", word: "المدن" },
  origins: { motif: "threads", tint: "encyclopedia", word: "الأصول" },
  science: { motif: "astrolabe", tint: "encyclopedia", word: "العلم" },
  history: { motif: "years", tint: "encyclopedia", word: "التاريخ" },
  notFound: { motif: "sieve", tint: "encyclopedia", word: "التحقق" },
  quranMap: { motif: "cells", tint: "overview", word: "الخريطة" },
  knowledge: { motif: "graph", tint: "overview", word: "المعرفة" },
  galaxy: { motif: "orbits", tint: "overview", word: "المجرة" },
  assistant: { motif: "spring", tint: "work", word: "السؤال" },
  paths: { motif: "stairs", tint: "overview", word: "الطريق" },
  claims: { motif: "scales", tint: "work", word: "هل قيل؟" },
  phrases: { motif: "pages", tint: "work", word: "من أين؟" },
  tests: { motif: "answers", tint: "work", word: "الاختبار" },
  debates: { motif: "talk", tint: "work", word: "المناظرة" },
  bookmarks: { motif: "ribbons", tint: "work", word: "العلامات" },
} as const satisfies Record<string, SectionLook>;

export type SectionName = keyof typeof LOOKS;
