import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasWorking, quoteRows, withQuoteTranslations } from "./quote-pairs";

describe("withQuoteTranslations", () => {
  it("puts the Russian after its quotation and leaves the others", () => {
    const text = "Он сказал: «نعم» и «لا» (вымышленный пример).";
    expect(withQuoteTranslations(text, { نعم: { text: "Да", by: null } })).toBe("Он сказал: «نعم» — «Да» и «لا» (вымышленный пример).");
    expect(withQuoteTranslations("«نعم»", { نعم: { text: "Да", by: "Центр «Пример»" } })).toBe("«نعم» — «Да» [перевод: Центр „Пример“]");
    expect([hasWorking({ a: { text: "", by: null } }), hasWorking({ a: { text: "", by: "Имя" } }), hasWorking({})]).toEqual([true, false, false]);
    expect(withQuoteTranslations("«constructor»", {})).toBe("«constructor»");
  });
});

describe("quoteRows", () => {
  it("sets the languages side by side, in the order of the text", () => {
    const of = (text: string) => ({ text, by: null });
    expect(quoteRows(["أ", "ب", "ج"], { أ: of("А") }, { ب: of("B"), أ: of("A") })).toEqual([
      { quote: "أ", ru: of("А"), en: of("A") },
      { quote: "ب", ru: null, en: of("B") },
    ]);
  });
});

describe("the English of the quotations", () => {
  const rows = (language: string) =>
    readFileSync(join(process.cwd(), `../data/sources/working-${language}/quotes.tsv`), "utf8").split("\n").filter(Boolean).map((line) => line.split("\t"));
  it("has the same quotations as the Russian, on the same terms", () => {
    const en = rows("en");
    expect(en.map(([address, quote]) => [address, quote])).toEqual(rows("ru").map(([address, quote]) => [address, quote]));
    for (const [address, , text, version = ""] of en) {
      expect([address, version.startsWith("quran.en.")]).toEqual([address, address.startsWith("quran.")]);
      expect([address, /[«»а-я]/i.test(text)]).toEqual([address, false]);
      for (const [open, close] of ["“”", "[]", "()"]) expect([address, open, text.split(open).length]).toEqual([address, open, text.split(close).length]);
    }
  });
  it("stands beside whole Russian hadiths too, with a note where they have one", () => {
    const read = (language: string, name: string) =>
      readFileSync(join(process.cwd(), `../data/sources/working-${language}/${name}`), "utf8").split("\n").filter(Boolean).map((line) => line.split("\t"));
    const ru = new Map(["hadith.tsv", "hadith-2.tsv", "hadith-3.tsv", "hadith-4.tsv", "hadith-5.tsv", "hadith-6.tsv", "hadith-7.tsv", "hadith-8.tsv", "hadith-9.tsv", "hadith-10.tsv", "hadith-11.tsv", "hadith-12.tsv", "hadith-13.tsv", "hadith-14.tsv", "hadith-15.tsv", "hadith-16.tsv", "hadith-17.tsv", "hadith-18.tsv", "hadith-19.tsv", "hadith-20.tsv", "hadith-21.tsv", "hadith-22.tsv", "hadith-23.tsv"].flatMap((name) => read("ru", name)).map(([address, , note = ""]) => [address, note]));
    const en = ["hadith.tsv", "hadith-2.tsv", "hadith-3.tsv", "hadith-4.tsv", "hadith-5.tsv", "hadith-6.tsv", "hadith-7.tsv", "hadith-8.tsv", "hadith-9.tsv", "hadith-10.tsv", "hadith-11.tsv", "hadith-12.tsv", "hadith-13.tsv", "hadith-14.tsv", "hadith-15.tsv", "hadith-16.tsv", "hadith-17.tsv", "hadith-18.tsv", "hadith-19.tsv"].flatMap((name) => read("en", name));
    // These have a published English translation (HadeethEnc.com): no working one.
    expect([...ru.keys()].filter((address) => !en.some((row) => row[0] === address))).toEqual(["bukhari.3", "muslim.1407.3", "muslim.537.1"]);
    for (const [address, text, note = ""] of en) {
      expect([address, note !== ""]).toEqual([address, ru.get(address) !== ""]);
      expect([address, /[«»а-я]/i.test(text)]).toEqual([address, false]);
      for (const [open, close] of ["“”", "[]", "()"]) expect([address, open, text.split(open).length]).toEqual([address, open, text.split(close).length]);
    }
  });
});

describe("the working translations", () => {
  const dir = join(process.cwd(), "../data/sources/working-ru");
  const rows = (name: string) => readFileSync(join(dir, name), "utf8").split("\n").filter(Boolean).map((line) => line.split("\t"));
  it("have their quotes and brackets in pairs", () => {
    for (const name of ["hadith.tsv", "hadith-2.tsv", "hadith-3.tsv", "hadith-4.tsv", "hadith-5.tsv", "hadith-6.tsv", "hadith-7.tsv", "hadith-8.tsv", "hadith-9.tsv", "hadith-10.tsv", "hadith-11.tsv", "hadith-12.tsv", "hadith-13.tsv", "hadith-14.tsv", "hadith-15.tsv", "hadith-16.tsv", "hadith-17.tsv", "hadith-18.tsv", "hadith-19.tsv", "hadith-20.tsv", "hadith-21.tsv", "hadith-22.tsv", "hadith-23.tsv", "quotes.tsv"])
      for (const [address, a, b = ""] of rows(name)) {
        const text = name === "quotes.tsv" ? b : a;
        for (const [open, close] of ["«»", "„“", "[]", "()"]) expect([address, open, text.split(open).length]).toEqual([address, open, text.split(close).length]);
      }
  });
  it("take every ayah from a published translation, and only ayahs", () => {
    for (const [address, , , version = ""] of rows("quotes.tsv")) expect([address, version !== ""]).toEqual([address, address.startsWith("quran.")]);
  });
  it("have no guillemets inside a quotation: they would cut it", () => {
    for (const [address, quote, russian] of rows("quotes.tsv")) expect([address, /[«»]/.test(quote + russian)]).toEqual([address, false]);
  });
});
