import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasWorking, withQuoteTranslations } from "./quote-pairs";

describe("withQuoteTranslations", () => {
  it("puts the Russian after its quotation and leaves the others", () => {
    const text = "Он сказал: «نعم» и «لا» (вымышленный пример).";
    expect(withQuoteTranslations(text, { نعم: { text: "Да", by: null } })).toBe("Он сказал: «نعم» — «Да» и «لا» (вымышленный пример).");
    expect(withQuoteTranslations("«نعم»", { نعم: { text: "Да", by: "Центр «Пример»" } })).toBe("«نعم» — «Да» [перевод: Центр „Пример“]");
    expect([hasWorking({ a: { text: "", by: null } }), hasWorking({ a: { text: "", by: "Имя" } }), hasWorking({})]).toEqual([true, false, false]);
    expect(withQuoteTranslations("«constructor»", {})).toBe("«constructor»");
  });
});

describe("the working translations", () => {
  const dir = join(process.cwd(), "../data/sources/working-ru");
  const rows = (name: string) => readFileSync(join(dir, name), "utf8").split("\n").filter(Boolean).map((line) => line.split("\t"));
  it("have their quotes and brackets in pairs", () => {
    for (const name of ["hadith.tsv", "hadith-2.tsv", "hadith-3.tsv", "hadith-4.tsv", "hadith-5.tsv", "quotes.tsv"])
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
