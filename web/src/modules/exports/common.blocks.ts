import { type HadithRef, inLanguage } from "@/modules/hadith";
import { type AyahTranslation, type ListedAyah, parseTranslation, translationPlain } from "@/modules/quran";
import { markText } from "@/modules/translations";
import { activeLocale, type Messages } from "@/shared/i18n";
import { splitArabic } from "./export.inline";
import type { Block, CitedWork, HeadingLevel } from "./export.types";

// The pieces every document is put together from.

export const para = (text: string, extra: Partial<Extract<Block, { kind: "para" }>> = {}): Block => ({
  kind: "para",
  runs: splitArabic(text),
  ...extra,
});

export const note = (text: string): Block => para(text, { small: true, muted: true });

// Under a text with the working translations of its quotations.
export const quotesNote = (m: Messages) => note(`${m.translations.ofQuotes}: ${markText()}`);

// Headings of a part that starts "depth" levels deeper: 0 in a file of its
// own, 2 inside the encyclopedia (part → topic → its sections).
export function headingsAt(depth: number) {
  return (level: number, text: string): Block => ({ kind: "heading", level: Math.min(level + depth, 5) as HeadingLevel, text });
}

// Ayahs with their translation; its translator, source and version are named
// once in a list, on the first.
export function ayahBlocks(ayahs: ListedAyah[], muted = false): Block[] {
  const marked = ayahs.findIndex((a) => a.translation);
  return ayahs.map((a, i) => ({
    kind: "fragment",
    ref: `${a.sura}:${a.ayah} · ${a.suraName}`,
    text: a.text,
    muted,
    ...(a.translation && { translation: ayahTranslationText(a.translation, i === marked) }),
  }));
}

// The words as the edition prints them, its notes after them.
export function ayahTranslationText({ content, by, source }: AyahTranslation, marked = true): string {
  const notes = parseTranslation(content).flatMap((p) => (p.kind === "note" ? [p.text] : []));
  return [...(marked ? [`${markText(by)}, ${source}:`] : []), translationPlain(content), ...notes].join("\n");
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
      ...(item.translation && { translation: translationText(inLanguage(item.translation, activeLocale())[0], m) }),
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
