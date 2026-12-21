import { describe, expect, it } from "vitest";
import { paragraphs, splitArabic } from "./export.inline";

describe("splitArabic", () => {
  it("keeps Russian text as it is", () => {
    expect(splitArabic("Позиция без цитат.")).toEqual([{ text: "Позиция без цитат." }]);
  });

  it("marks an Arabic quotation and leaves the guillemets outside", () => {
    expect(splitArabic("Он пишет: «قال رسول الله» (Бухари 1).")).toEqual([
      { text: "Он пишет: «" },
      { text: "قال رسول الله", arabic: true },
      { text: "» (Бухари 1)." },
    ]);
  });

  it("keeps punctuation between Arabic words inside one run", () => {
    const pieces = splitArabic("«بسم الله، الرحمن الرحيم»");
    expect(pieces.filter((p) => p.arabic)).toEqual([{ text: "بسم الله، الرحمن الرحيم", arabic: true }]);
  });

  it("splits a text with two quotations into five pieces", () => {
    expect(splitArabic("«كتب» и «قرأ»")).toHaveLength(5);
  });
});

describe("paragraphs", () => {
  it("splits by an empty line and drops empty ones", () => {
    expect(paragraphs("Первый.\n\nВторой\nстрока.\n \n\n")).toEqual(["Первый.", "Второй\nстрока."]);
  });
});
