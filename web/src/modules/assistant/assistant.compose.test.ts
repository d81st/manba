import { describe, expect, it } from "vitest";
import { around, countSources, focusCards, groupCards, pickLeads, type SectionHit } from "./assistant.compose";
import type { AnswerSection } from "./assistant.types";
import { checkAnswerInput } from "./assistant.validation";

// Made-up texts: only the addresses and the sides matter here.
const ref = (section: AnswerSection, address: string, translation: string | null = "вымышленный текст"): SectionHit => ({
  section,
  hit: {
    address,
    label: address.replace("quran.", "").replace(".", ":"),
    title: "",
    href: "/",
    text: "",
    translation,
    translationLanguage: "ru",
    translator: null,
    hadithTranslation: null,
    level: 1,
    canon: address.startsWith("quran") ? "common" : address.startsWith("kafi") ? "shia" : "sunni",
    concepts: [],
  },
});

const cards = groupCards([
  ref("direct", "quran.9.5"),
  ref("direct", "quran.2.190"),
  ref("direct", "quran.2.191"),
  ref("direct", "quran.9.29"),
  ref("direct", "bukhari.25", null),
  ref("direct", "bukhari.30"),
  ref("direct", "kafi.1.1.1", null),
  ref("limits", "quran.2.192", "а если они прекратят"),
  ref("context", "quran.60.8"),
]);

describe("groupCards", () => {
  it("puts ayahs in a row on one card, inside one section only", () => {
    expect(cards.map((c) => c.label)).toEqual(["9:5", "2:190–191", "9:29", "bukhari:25", "bukhari:30", "kafi:1.1.1", "2:192", "60:8"]);
  });
});

describe("pickLeads", () => {
  it("shows both sides and a condition at once", () => {
    const { leads, more } = pickLeads(cards);
    expect(leads.map((c) => c.label)).toEqual(["9:5", "2:190–191", "bukhari:30", "kafi:1.1.1", "2:192"]);
    expect(more).toHaveLength(3);
  });
});

describe("focusCards", () => {
  it("brings the texts with the added words forward", () => {
    const { cards: list, focused } = focusCards(cards, ["прекрат"]);
    expect(focused).toBe(true);
    expect(list[0].label).toBe("2:192");
    expect(focusCards(cards, ["нигде"])).toMatchObject({ focused: false });
  });
});

describe("countSources and around", () => {
  it("counts by side", () => {
    expect(countSources(cards.flatMap((c) => c.hits))).toEqual({ quran: 6, hadith: 3, sunni: 2, shia: 1 });
  });
  it("takes two ayahs on each side", () => {
    expect(around(cards[1])).toEqual([188, 189, 190, 191, 192, 193].map((n) => `quran.2.${n}`));
    expect(around(cards[3])).toEqual([]);
  });
});

describe("checkAnswerInput", () => {
  const raw = {
    slug: "Fasting", question: "Пост?", questionEn: "", phrasings: "пост\n=я пощусь\nпост", related: "zakat, hajj", topic: "",
    status: "review", direct: "2:183-184, Бухари 1904", limits: "2:184", context: "", hard: false,
  };
  it("reads the form, an address once", () => {
    const { input, problem } = checkAnswerInput(raw);
    expect(problem).toBeUndefined();
    expect(input).toMatchObject({ slug: "fasting", phrasings: ["пост", "=я пощусь"], related: ["zakat", "hajj"] });
    expect(input.refs.map((r) => r.address)).toEqual(["quran.2.183", "quran.2.184", "bukhari.1904"]);
  });
  it("names the mistake", () => {
    expect(checkAnswerInput({ ...raw, direct: "просто слова" }).problem).toBe("refs");
    expect(checkAnswerInput({ ...raw, slug: "пост" }).problem).toBe("slug");
    expect(checkAnswerInput({ ...raw, direct: "", limits: "" }).problem).toBe("refs");
  });
});
