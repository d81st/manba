import { describe, expect, it } from "vitest";
import { messagesFor } from "@/shared/i18n";
import type { PublicTopic } from "@/modules/topics";
import { encyclopediaBlocks, type EncyclopediaData } from "./encyclopedia.blocks";
import { worksOfDates, worksOfParallel, worksOfTerm, worksOfTopic } from "./export.works";
import type { Block } from "./export.types";

// Fictional test data: no real topic, term, event, quotation or source.
const topic = (id: number, category: string, title: string): PublicTopic => ({
  id,
  slug: `test-${id}`,
  category,
  status: "published",
  title,
  question: "Вымышленный вопрос?",
  updatedAt: "",
  updatedBy: "",
  place: null,
  support: {
    books: 1,
    byCanon: { common: 1, sunni: 0, shia: 0, external: 0 },
    sides: [],
    quotesFound: 0,
    quotesTotal: 0,
    checkedBy: "none",
  },
  circumstances: "",
  circumstancesNote: "",
  main: [],
  mainHadiths: [{ address: "bukhari.1", title: "Сборник 1", href: "/", more: 3, items: [{ label: "", text: "أ", translation: null }] }],
  circumstancesRefs: [],
  circumstancesHadiths: [],
  circumstancesQuotes: {},
  circumstancesTranslated: false,
  circumstancesQuoteRows: [],
  versions: null,
  events: [],
  places: [],
  relatedRefs: [],
  relatedHadiths: [],
  sides: [],
  terms: [],
  related: [],
});

const date = { quote: "قول", holder: "Рассказчик", month: null, day: null, variant: false, note: "" };
const data: EncyclopediaData = {
  topics: [topic(1, "general", "Общая"), topic(2, "science", "Учёный"), topic(3, "science_claims", "Утверждение")],
  terms: [
    {
      id: 1,
      slug: "test",
      arabic: "كلمة",
      transliteration: "калима",
      translation: "Вымышленный термин",
      short: "Коротко.",
      status: "published",
      isBasic: false,
      basicOrder: null,
      updatedAt: "",
      updatedBy: "",
      detail: "Первый.\n\nВторой.",
      refs: [{ address: "quran.1.1", sura: 1, ayah: 1, suraName: "Test", text: "نص", translation: null, others: [] }],
      hadiths: [],
      definitions: [{ holder: "Школа", recognition: "minority", text: "Понимание.", sourceNote: "", refs: [], hadiths: [] }],
      related: [],
    },
  ],
  sira: {
    places: [],
    events: [
      {
        id: 1,
        slug: "e",
        kind: "life",
        title: "Вымышленное событие",
        status: "published",
        position: 0,
        place: null,
        topic: null,
        dates: [
          { ...date, address: "ibn_hisham.1.2", year: 2, age: null },
          { ...date, address: "tarikh_khalifa.1.3", year: 3, age: null, variant: true },
        ],
      },
    ],
    people: [
      { id: 1, slug: "a", name: "Первый", nameAr: "", forms: [], status: "published", topic: null },
      { id: 2, slug: "b", name: "Второй", nameAr: "", forms: [], status: "published", topic: null },
    ],
    relations: [{ id: 1, a: "a", b: "b", kind: "parent", address: "ibn_hisham.1.4", quote: "قول", note: "", status: "published" }],
  },
  history: [
    {
      id: 1,
      slug: "h",
      layer: "texts",
      title: "Вымышленная книга",
      status: "published",
      topic: null,
      dates: [{ ...date, address: "tarikh_tabari.1.5", yearAh: 100, yearCe: null }],
    },
  ],
  parallels: [
    {
      id: 1,
      slug: "p",
      title: "Вымышленная связь",
      tradition: "judaism",
      kind: "motif",
      degree: "parallel",
      basis: "text",
      status: "published",
      islam: "1:1",
      external: "",
      quotes: {},
      quotesTranslated: { basis: false, tradition: true, research: false },
      basisNote: "",
      traditionReading: "Трактовка.",
      traditionNote: "",
      researchReading: "",
      researchNote: "",
      islamItems: [{ kind: "ayah", address: "quran.1.1", label: "1:1 Test", href: "/", text: "نص", translation: null, others: [] }],
      externalItems: [
        {
          kind: "external",
          label: "Место 1:1",
          href: "/",
          dir: "rtl",
          language: "he",
          verses: [{ address: "tanakh.gen.1.1", n: 1, original: "מלה", translation: "" }],
        },
      ],
      basisItems: [],
      traditionItems: [],
      researchItems: [],
    },
  ],
};

const m = messagesFor("ru");
const meta = { title: m.exports.wholeTitle, draft: false, builtAt: "1 января 2026 г." };
const blocks = encyclopediaBlocks(data, meta, [{ title: "Книга", source: "Корпус", license: "CC BY 3.0" }], m);
const headings = (level: number) => blocks.flatMap((b: Block) => (b.kind === "heading" && b.level === level ? [b.text] : []));
const texts = blocks.map((b) => (b.kind === "para" ? b.runs.map((r) => r.text).join("") : "text" in b ? b.text : ""));

describe("encyclopediaBlocks", () => {
  it("opens with the title and the contents", () => {
    expect(blocks[0]).toEqual({ kind: "title", text: m.exports.wholeTitle });
    expect(blocks.findIndex((b) => b.kind === "contents")).toBeLessThan(blocks.findIndex((b) => b.kind === "heading"));
  });

  it("leaves out the parts with nothing published", () => {
    expect(headings(1)).toEqual([
      "Темы",
      "Жизнеописание пророка",
      "Историческая линия",
      "Истоки и связи",
      "Ислам и наука: Учёные и их сочинения",
      "Ислам и наука: Утверждения о научных открытиях в текстах",
      "Словарь терминов",
      "Источники и лицензии",
    ]);
  });

  it("puts topics and terms at level 2, their sections deeper", () => {
    expect(headings(2)).toEqual(expect.arrayContaining(["Общая", "Учёный", "Утверждение", "Вымышленный термин"]));
    expect(headings(3)).toEqual(expect.arrayContaining(["Позиции", "Вымышленное событие", "Как понимают термин"]));
    expect(headings(4)).toContain("Школа — гипотеза меньшинства");
  });

  it("gives every source's date of an event with its words", () => {
    const refs = blocks.flatMap((b) => (b.kind === "fragment" ? [b.ref] : []));
    expect(refs).toContain("Ибн Хишам 1:2 · Рассказчик");
    expect(refs).toContain("Халифа 1:3 · Рассказчик · другое сообщение");
    expect(texts.some((s) => s.startsWith("2 г. х. (≈"))).toBe(true);
    expect(texts).toContain("Первый — родитель; Второй — ребёнок");
  });

  it("says how many texts of a reference stay on the site", () => {
    expect(texts).toContain("Сборник 1: ещё 3 — на сайте");
  });

  it("shows both readings of a link and the other text with its translation", () => {
    expect(headings(4)).toEqual(expect.arrayContaining([m.origins.tradition, m.origins.research]));
    expect(texts).toContain(m.origins.notWritten);
    expect(blocks).toContainEqual({ kind: "fragment", ref: "Место 1:1", text: "מלה", script: "hebrew", translation: m.external.noTranslation });
  });

  it("knows every work whose text it quotes", () => {
    const works = [...data.topics.flatMap(worksOfTopic), ...data.terms.flatMap(worksOfTerm), ...data.parallels.flatMap(worksOfParallel), ...worksOfDates(data.sira, data.history)];
    expect([...new Set(works)].sort()).toEqual(["bukhari", "ibn_hisham", "quran", "tanakh", "tarikh_khalifa", "tarikh_tabari"]);
  });
});
