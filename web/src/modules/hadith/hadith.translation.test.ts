import { describe, expect, it } from "vitest";
import { inLanguage } from "./hadith.translation";
import type { HadithTranslationText } from "./hadith.types";

const text = (language: "ru" | "en"): HadithTranslationText => ({ language, text: "", url: null, share: 1, working: true, note: null, version: null });
const order = (t: HadithTranslationText, language: "ru" | "en") => inLanguage(t, language).map((x) => x?.language);

describe("inLanguage", () => {
  it("puts the language of the reader first, and shows the only one there is", () => {
    const both = { ...text("ru"), other: text("en") };
    expect([order(both, "ru"), order(both, "en")]).toEqual([["ru", "en"], ["en", "ru"]]);
    expect([order(text("ru"), "en"), order(text("en"), "ru")]).toEqual([["ru"], ["en"]]);
  });
});
