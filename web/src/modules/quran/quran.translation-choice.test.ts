import { describe, expect, it } from "vitest";
import { chosenTranslations, forLocale, isTranslationsChoice, toggledTranslations, translationKey } from "./quran.translation-choice";

const all = [{ key: "a" }, { key: "b" }, { key: "c" }];
const keys = (list: { key: string }[]) => list.map((tr) => tr.key).join("");

describe("the choice of translations", () => {
  it("keeps one key for every version of a translation", () => {
    expect(translationKey("quran.ru.rwwad-1-0-1")).toBe("rwwad");
    expect(translationKey("quran.ru.sablukov1894")).toBe("sablukov1894");
    expect(translationKey("quran.en.rwwad-1-0-22")).toBe("en_rwwad");
    expect(translationKey("quran.en.hilali_khan-1-1-3")).toBe("en_hilali_khan");
  });

  it("puts the language of the interface first", () => {
    const both = [{ key: "a", language: "ru" }, { key: "b", language: "ru" }, { key: "en_a", language: "en" }];
    expect(forLocale(both, "ru").map((tr) => tr.key)).toEqual(["a", "b", "en_a"]);
    expect(forLocale(both, "en").map((tr) => tr.key)).toEqual(["en_a", "a", "b"]);
  });

  it("shows the first one until the reader chooses, and none when asked", () => {
    expect(keys(chosenTranslations(all, undefined))).toBe("a");
    expect(keys(chosenTranslations(all, "c,b"))).toBe("bc");
    expect(keys(chosenTranslations(all, "none"))).toBe("");
    // A translation that is no longer published.
    expect(keys(chosenTranslations(all, "gone"))).toBe("a");
    expect(chosenTranslations([], "a")).toEqual([]);
  });

  it("turns one on and off", () => {
    expect(toggledTranslations(all, [all[0]], "c")).toBe("a,c");
    expect(toggledTranslations(all, [all[0], all[2]], "a")).toBe("c");
    expect(toggledTranslations(all, [all[0]], "a")).toBe("none");
  });

  it("accepts only lists of keys", () => {
    expect(isTranslationsChoice("a,b")).toBe(true);
    expect(isTranslationsChoice("none")).toBe(true);
    for (const bad of ["", "a;b", "a,", null, "x".repeat(201)]) expect(isTranslationsChoice(bad)).toBe(false);
  });
});
