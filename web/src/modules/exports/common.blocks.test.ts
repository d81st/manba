import { describe, expect, it } from "vitest";
import type { HadithRef } from "@/modules/hadith";
import { getMessages } from "@/shared/i18n";
import { hadithBlocks } from "./common.blocks";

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
    const base = { text: "Вымышленный перевод", share: 1, note: null };
    expect(of({ ...base, url: null, working: true, note: "Слово", version: "1" })).toMatchObject({
      translation: "Рабочий перевод · Claude (ИИ) · специалистом не проверен:\nВымышленный перевод\nПримечание: Слово",
    });
    expect(of({ ...base, url: "https://hadeethenc.com/x", working: false, version: "2.25.0" })).toMatchObject({
      translation: "Изданный перевод · HadeethEnc.com 2.25.0 (https://hadeethenc.com/x):\nВымышленный перевод",
    });
    expect(of(null)).not.toHaveProperty("translation");
  });
});
