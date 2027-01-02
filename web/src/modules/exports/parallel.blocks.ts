import { markText } from "@/modules/translations";
import type { PublicParallel, RefItem } from "@/modules/origins";
import type { Messages } from "@/shared/i18n";
import { ayahTranslationText, hadithBlocks, headingsAt, note, para, quotesNote } from "./common.blocks";
import { paragraphs } from "./export.inline";
import type { Block } from "./export.types";

function itemBlocks(items: RefItem[], m: Messages): Block[] {
  return items.flatMap((item): Block[] => {
    if (item.kind === "hadith") return hadithBlocks([item.ref], m);
    if (item.kind === "ayah") return [{ kind: "fragment", ref: item.label, text: item.text, ...(item.translation && { translation: ayahTranslationText(item.translation) }) }];
    return item.verses.map((v) => ({
      kind: "fragment",
      ref: item.verses.length > 1 ? `${item.label} · ${v.n}` : item.label,
      text: v.original,
      script: item.dir === "rtl" ? "hebrew" : "ltr",
      translation: v.translation ? `${markText(m.translations.synodal)}: ${v.translation}` : m.external.noTranslation,
    }));
  });
}

// A link of «Истоки и связи» in the order of its page: both texts, the kind,
// the degree and the basis, and both readings of the likeness, each with its
// sources. The file, like the page, draws no conclusion.
export function parallelBody(p: PublicParallel, m: Messages, depth = 0): Block[] {
  const t = m.origins;
  const h = headingsAt(depth);
  const name = (names: object, key: string) => (names as Record<string, string>)[key] ?? key;
  const reading = (title: string, text: string, translated: boolean, items: RefItem[], outside: string): Block[] => [
    h(2, title),
    ...(text ? paragraphs(text).map((x) => para(x)) : [note(t.notWritten)]),
    ...(translated ? [quotesNote(m)] : []),
    ...(text ? itemBlocks(items, m) : []),
    ...(text && outside ? [note(`${t.notInLibrary}: ${outside}`)] : []),
  ];
  return [
    note([name(t.traditions, p.tradition), name(t.kinds, p.kind), name(t.degrees, p.degree)].join(" · ")),
    note(name(t.degreeHints, p.degree)),
    h(1, t.islam),
    ...itemBlocks(p.islamItems, m),
    h(1, t.external),
    ...itemBlocks(p.externalItems, m),
    h(1, `${t.basis}: ${name(t.bases, p.basis)}`),
    ...paragraphs(p.basisNote).map((x) => para(x)),
    ...(p.quotesTranslated.basis ? [quotesNote(m)] : []),
    ...itemBlocks(p.basisItems, m),
    h(1, t.readings),
    ...reading(t.tradition, p.traditionReading, p.quotesTranslated.tradition, p.traditionItems, p.traditionNote),
    ...reading(t.research, p.researchReading, p.quotesTranslated.research, p.researchItems, p.researchNote),
  ];
}
