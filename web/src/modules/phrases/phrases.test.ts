import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { originOf, ORIGINS } from "./phrases.types";
import { checkPhraseInput, parsePlaces, plainWords } from "./phrases.validation";

describe("places", () => {
  it("knows the origin by the address", () => {
    expect(["quran.7.40", "kafi.1.1.1", "nt.1.19.24", "tanakh.2.21.24"].map(originOf)).toEqual(["quran", "hadith", "bible", "bible"]);
  });
  it("reads the Quran, the hadith and the Bible in one list", () => {
    expect(parsePlaces("7:40, Бухари 6133; От Матфея 19:24")).toEqual(["quran.7.40", "bukhari.6133", "nt.1.19.24"]);
    expect(parsePlaces("")).toEqual([]);
    expect(parsePlaces("7:40, просто слова")).toBeNull();
  });
  it("drops the marks of the translator's additions", () => {
    expect(plainWords("если {[деяние]} будет\n весом")).toBe("если деяние будет весом");
  });
});

describe("checkPhraseInput", () => {
  // Made-up phrase.
  const raw = { slug: "example", address: "7:40", excerpt: "вымышленная фраза", near: "От Матфея 19:24, 7:40", note: "", noteEn: "", status: "review", hard: false };
  it("reads the form; the phrase's own place is not «near»", () => {
    const { input, problem } = checkPhraseInput(raw);
    expect(problem).toBeUndefined();
    expect(input).toMatchObject({ address: "quran.7.40", near: ["nt.1.19.24"] });
  });
  it("names the mistake", () => {
    expect(checkPhraseInput({ ...raw, address: "7:40-41" }).problem).toBe("refs");
    expect(checkPhraseInput({ ...raw, near: "неизвестно" }).problem).toBe("refs");
    expect(checkPhraseInput({ ...raw, excerpt: " " }).problem).toBe("excerpt");
    expect(checkPhraseInput({ ...raw, slug: "пример" }).problem).toBe("slug");
  });
});

// The list of migration 122: no book is shown as harsher than the others.
describe("the first phrases", () => {
  const sql = readFileSync(join(process.cwd(), "../db/migrations/122_phrases.sql"), "utf8");
  const phrases = [...sql.matchAll(/^ {4}\('([a-z0-9-]+)', '([a-z_.0-9]+)', '(.+)',\n {5}ARRAY\[(.*)\]::text\[\], (true|false),/gm)].map(([, slug, address, , , hard]) => ({ slug, origin: originOf(address), hard: hard === "true" }));
  it("takes the three books evenly, harsh phrases included", () => {
    expect(phrases).toHaveLength(65);
    const count = (hard: boolean) => ORIGINS.map((o) => phrases.filter((p) => p.origin === o && (!hard || p.hard)).length);
    expect(new Set(count(true)).size).toBe(1);
    expect(Math.max(...count(false)) - Math.min(...count(false))).toBeLessThanOrEqual(1);
  });
});
