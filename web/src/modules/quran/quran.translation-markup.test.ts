import { describe, expect, it } from "vitest";
import { markTranslation, parseTranslation, translationPlain, translationWords } from "./quran.translation-markup";

// Sample strings are made up for the test (not a source text).
describe("parseTranslation", () => {
  it("splits added words and notes from the text", () => {
    expect(parseTranslation("Абв {где} эж[[Пример.]]. Зи")).toEqual([
      { kind: "text", text: "Абв " },
      { kind: "added", text: "где" },
      { kind: "text", text: " эж" },
      { kind: "note", text: "Пример." },
      { kind: "text", text: ". Зи" },
    ]);
  });

  it("keeps unmatched brackets as text", () => {
    expect(parseTranslation("а { б [[ в")).toEqual([{ kind: "text", text: "а { б [[ в" }]);
  });

  it("gives the plain text without notes", () => {
    expect(translationPlain("Абв {где}[[Пример.]] эж")).toBe("Абв где эж");
  });
});

// Made-up strings again; the real files are checked when they are loaded.
describe("markTranslation", () => {
  it("marks bracketed words as added and keeps the brackets", () => {
    const marked = markTranslation("1. Абв (где) эж [зи (ик)]", "");
    expect(parseTranslation(marked)).toEqual([
      { kind: "text", text: "1. Абв " },
      { kind: "added", text: "(где)" },
      { kind: "text", text: " эж " },
      { kind: "added", text: "[зи (ик)]" },
    ]);
  });

  it("puts each note at its mark, also inside brackets", () => {
    const text = "Абв[1] где [эж[2] зи]";
    const marked = markTranslation(text, "[1] Пример.\n[2] Другой [пример] тут.");
    expect(parseTranslation(marked).filter((p) => p.kind === "note")).toEqual([
      { kind: "note", text: "[1] Пример.", mark: "[1]" },
      { kind: "note", text: "[2] Другой [пример] тут.", mark: "[2]" },
    ]);
    expect(translationWords(marked)).toBe(text);
  });

  it("keeps a bracket at the end of a note", () => {
    const text = "Абв[1] [где[2]] эж";
    const marked = markTranslation(text, "[1] Пример [тут: 1]\n[2] Другой [там]");
    expect(parseTranslation(marked).filter((p) => p.kind === "note").map((p) => p.text)).toEqual(["[1] Пример [тут: 1]", "[2] Другой [там]"]);
    expect(translationWords(marked)).toBe(text);
  });

  it("keeps curly brackets of the text and pairs of unlike brackets", () => {
    for (const text of ["Абв {где} эж", "Абв (где] эж"]) expect(translationWords(markTranslation(text, ""))).toBe(text);
  });

  it("refuses a mark without a note, a note without a mark and an open bracket", () => {
    expect(() => markTranslation("Абв[1]", "")).toThrow();
    expect(() => markTranslation("Абв", "[1] Пример.")).toThrow();
    expect(() => markTranslation("Абв (где", "")).toThrow();
  });
});
