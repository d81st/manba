import type { HadithTranslationText } from "./hadith.types";

// The translation in that language, then the other one; where only one of
// them exists it comes first whatever its language is, and its mark names it.
export function inLanguage(translation: HadithTranslationText, language: "ru" | "en"): [HadithTranslationText, HadithTranslationText?] {
  const { other } = translation;
  if (!other) return [translation];
  return other.language === language ? [other, translation] : [translation, other];
}
