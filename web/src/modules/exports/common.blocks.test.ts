import { describe, expect, it } from "vitest";
import type { HadithRef } from "@/modules/hadith";
import { getMessages } from "@/shared/i18n";
import { ayahBlocks, hadithBlocks } from "./common.blocks";

// Made-up hadith.
const ref = (translation: HadithRef["items"][number]["translation"]): HadithRef => ({
  address: "bukhari.1",
  title: "Бухари 1",
  href: "/hadith/bukhari/1",
  items: [{ label: "", text: "نص", translation }],
  more: 0,
});

describe("hadithBlocks", () => {
  it("says in the file whose translation it is", () => {
    const of = (t: Parameters<typeof ref>[0]) => hadithBlocks([ref(t)], getMessages())[0];
    const base = { text: "Вымышленный перевод", language: "ru" as const, share: 1, note: null };
    expect(of({ ...base, url: null, working: true, note: "Слово", version: "1" })).toMatchObject({
      translation: "Рабочий перевод · специалистом не проверен:\nВымышленный перевод\nПримечание: Слово",
    });
    expect(of({ ...base, url: "https://hadeethenc.com/x", working: false, version: "2.25.0" })).toMatchObject({
      translation: "Изданный перевод · HadeethEnc.com 2.25.0 (https://hadeethenc.com/x):\nВымышленный перевод",
    });
    expect(of(null)).not.toHaveProperty("translation");
  });
});

describe("ayahBlocks", () => {
  it("names the translator, the source and the version once, and keeps the notes", () => {
    // Made-up ayahs.
    const ayah = (n: number, content: string | null) => ({
      address: `quran.1.${n}`, sura: 1, ayah: n, suraName: "Test", text: "نص", others: [],
      translation: content === null ? null : { language: "ru" as const, content, by: "Центр «Пример»", source: "Example.com 1.0" },
    });
    const blocks = ayahBlocks([ayah(1, null), ayah(2, "Слова {вставка}[4][[[4] Сноска]]."), ayah(3, "Ещё")]);
    expect(blocks.map((b) => ("translation" in b ? b.translation : null))).toEqual([
      null,
      "Изданный перевод · Центр «Пример», Example.com 1.0:\nСлова вставка[4].\n[4] Сноска",
      "Ещё",
    ]);
  });
});
