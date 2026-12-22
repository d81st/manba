import { describe, expect, it } from "vitest";
import { chosenTranslations, isTranslationsChoice, toggledTranslations, translationKey } from "./quran.translation-choice";

const all = [{ key: "a" }, { key: "b" }, { key: "c" }];
const keys = (list: { key: string }[]) => list.map((tr) => tr.key).join("");

describe("the choice of translations", () => {
  it("keeps one key for every version of a translation", () => {
    expect(translationKey("quran.ru.rwwad-1-0-1")).toBe("rwwad");
    expect(translationKey("quran.ru.sablukov1894")).toBe("sablukov1894");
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
