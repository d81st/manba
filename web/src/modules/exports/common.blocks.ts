import type { HadithRef } from "@/modules/hadith";
import { markText } from "@/modules/translations";
import type { Messages } from "@/shared/i18n";
import { splitArabic } from "./export.inline";
import type { Block, CitedWork, HeadingLevel } from "./export.types";

// The pieces every document is put together from.

export const para = (text: string, extra: Partial<Extract<Block, { kind: "para" }>> = {}): Block => ({
  kind: "para",
  runs: splitArabic(text),
  ...extra,
});

export const note = (text: string): Block => para(text, { small: true, muted: true });

// Headings of a part that starts "depth" levels deeper: 0 in a file of its
// own, 2 inside the encyclopedia (part → topic → its sections).
export function headingsAt(depth: number) {
  return (level: number, text: string): Block => ({ kind: "heading", level: Math.min(level + depth, 5) as HeadingLevel, text });
}

type Ayah = { sura: number; ayah: number; suraName: string; text: string };

export function ayahBlocks(ayahs: Ayah[], muted = false): Block[] {
  return ayahs.map((a) => ({ kind: "fragment", ref: `${a.sura}:${a.ayah} · ${a.suraName}`, text: a.text, muted }));
}

// The translation under its text: whose it is, with the place and the version
// of a published one, then its words and the note.
function translationText({ text, url, version, note }: NonNullable<HadithRef["items"][number]["translation"]>, m: Messages): string {
  const mark = url ? `${markText("HadeethEnc.com")} ${version ?? ""} (${url})` : markText();
  return [`${mark}:`, text, ...(note ? [`${m.hadith.translation.note}: ${note}`] : [])].join("\n");
}

// Texts of a hadith or a page of a book; when the site shows only the first
// few of them, the file says how many more there are, as the page does.
export function hadithBlocks(hadiths: HadithRef[], m: Messages): Block[] {
  return hadiths.flatMap((h) => {
    const out: Block[] = h.items.map((item, i) => ({
      kind: "fragment",
      ref: item.label
        ? `${h.title} · ${item.label}`
        : h.items.length > 1
          ? `${h.title} · ${m.exports.variant} ${i + 1}`
          : h.title,
      text: item.text,
      ...(item.translation && { translation: translationText(item.translation, m) }),
    }));
    if (h.more > 0) out.push(note(`${h.title}: ${m.exports.moreTexts.replace("{count}", String(h.more))}`));
    return out;
  });
}

// The licenses of the quoted texts, at the end of every file.
export function sourceBlocks(works: CitedWork[], m: Messages, level: HeadingLevel = 2): Block[] {
  if (!works.length) return [];
  return [
    { kind: "heading", level, text: m.exports.sources },
    note(m.exports.sourcesHint),
    ...works.map((w) => para(`${w.title} — ${w.source} — ${w.license}`, { small: true })),
  ];
}
