import { describe, expect, it } from "vitest";
import { messagesFor } from "@/shared/i18n";
import type { PublicTopic } from "@/modules/topics";
import { topicBlocks } from "./topic.blocks";
import type { Block } from "./export.types";

// Fictional test data: not a real topic, quotation or source.
const topic: PublicTopic = {
  id: 1,
  slug: "test-topic",
  category: "general",
  status: "draft",
  title: "Вымышленная тема",
  question: "Вымышленный вопрос?",
  updatedAt: "",
  updatedBy: "",
  place: null,
  support: {
    books: 1,
    byCanon: { common: 1, sunni: 0, shia: 0, external: 0 },
    sides: [
      { title: "Сторона А", present: true },
      { title: "Сторона Б", present: false },
    ],
    quotesFound: 1,
    quotesTotal: 1,
    checkedBy: "none",
  },
  circumstances: "Первый абзац.\n\nВторой абзац с «كلمة».",
  circumstancesNote: "",
  main: [
    {
      sura: 1,
      from: 2,
      to: 2,
      ayahs: [{ address: "quran.1.2", sura: 1, ayah: 2, suraName: "Test", text: "نص", translation: null, others: [] }],
      before: [{ address: "quran.1.1", sura: 1, ayah: 1, suraName: "Test", text: "قبل", translation: null, others: [] }],
      after: [],
    },
  ],
  mainHadiths: [],
  circumstancesRefs: [],
  circumstancesHadiths: [],
  circumstancesQuotes: {},
  circumstancesTranslated: false,
  circumstancesQuoteRows: [],
  versions: null,
  events: [],
  places: [],
  relatedRefs: [],
  relatedHadiths: [
    { address: "x.1", title: "Сборник 1", href: "/", more: 0, items: [{ label: "", text: "أ", translation: null }, { label: "", text: "ب", translation: null }] },
  ],
  sides: [
    {
      title: "Сторона А",
      positions: [
        { side: "Сторона А", holder: "Учёный", recognition: "tradition", text: "Текст позиции.", sourceNote: "", refs: [], hadiths: [], quotes: {}, quotesTranslated: false, quoteRows: [] },
      ],
    },
  ],
  terms: [],
  related: [],
};

const meta = { title: topic.title, draft: true, builtAt: "1 января 2026 г." };
const works = [{ title: "Книга", source: "Корпус", license: "CC BY 3.0" }];
const texts = (blocks: Block[]) =>
  blocks.map((b) => (b.kind === "para" ? b.runs.map((r) => r.text).join("") : "text" in b ? b.text : ""));

describe("topicBlocks", () => {
  const blocks = topicBlocks(topic, meta, works, messagesFor("ru"));

  it("starts with the title and marks a draft", () => {
    expect(blocks[0]).toEqual({ kind: "title", text: "Вымышленная тема" });
    expect(texts(blocks)).toContain("ЧЕРНОВИК — не опубликовано, не проверено");
  });

  it("keeps the order of the page: texts, circumstances, positions", () => {
    const headings = blocks.flatMap((b) => (b.kind === "heading" && b.level === 1 ? [b.text] : []));
    expect(headings.indexOf("Тексты")).toBeLessThan(headings.indexOf("Обстоятельства"));
    expect(headings.indexOf("Обстоятельства")).toBeLessThan(headings.indexOf("Позиции"));
    expect(headings.at(-1)).toBe("Об этом файле");
  });

  it("gives every ayah under its address, the context ones muted", () => {
    const fragments = blocks.filter((b) => b.kind === "fragment");
    expect(fragments[0]).toMatchObject({ ref: "1:1 · Test", text: "قبل", muted: true });
    expect(fragments[1]).toMatchObject({ ref: "1:2 · Test", text: "نص", muted: false });
  });

  it("numbers several texts of one hadith", () => {
    const refs = blocks.flatMap((b) => (b.kind === "fragment" ? [b.ref] : []));
    expect(refs).toContain("Сборник 1 · Вариант 2");
  });

  it("names a side without a position and the degree of recognition", () => {
    expect(texts(blocks).some((s) => s.includes("Сторона Б — позиции нет"))).toBe(true);
    expect(texts(blocks)).toContain("Учёный — принято традицией");
  });

  it("splits the circumstances by paragraphs, Arabic written right to left", () => {
    const second = blocks.find((b) => b.kind === "para" && b.runs.some((r) => r.arabic));
    expect(second && second.kind === "para" && second.runs.find((r) => r.arabic)?.text).toBe("كلمة");
  });

  it("ends with the licenses of the works", () => {
    expect(texts(blocks).at(-1)).toBe("Книга — Корпус — CC BY 3.0");
  });
});
