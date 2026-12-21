import type { Messages } from "@/shared/i18n";
import type { HadithRef } from "@/modules/hadith";
import type { PublicTopic, TopicAyah } from "@/modules/topics";
import { paragraphs, splitArabic } from "./export.inline";
import type { Block, CitedWork, DocumentMeta } from "./export.types";

const para = (text: string, extra: Partial<Extract<Block, { kind: "para" }>> = {}): Block => ({
  kind: "para",
  runs: splitArabic(text),
  ...extra,
});

function ayahBlocks(ayahs: TopicAyah[], muted = false): Block[] {
  return ayahs.map((a) => ({ kind: "fragment", ref: `${a.sura}:${a.ayah} · ${a.suraName}`, text: a.text, muted }));
}

function hadithBlocks(hadiths: HadithRef[], variant: string): Block[] {
  return hadiths.flatMap((h) =>
    h.items.map((item, i) => ({
      kind: "fragment" as const,
      ref: item.label ? `${h.title} · ${item.label}` : h.items.length > 1 ? `${h.title} · ${variant} ${i + 1}` : h.title,
      text: item.text,
    })),
  );
}

// A topic as the blocks of a document, in the order of its page: the texts in
// full, the circumstances, the versions side by side, the positions of every
// side with their degree of recognition, the related places; then what the
// file is and the licenses of the texts it quotes.
export function topicBlocks(topic: PublicTopic, meta: DocumentMeta, works: CitedWork[], m: Messages): Block[] {
  const t = m.topics;
  const x = m.exports;
  const recognitions = m.admin.recognitions as Record<string, string>;
  const s = topic.support;
  const out: Block[] = [{ kind: "title", text: topic.title }, para(topic.question, { muted: true })];
  if (meta.draft) out.push(para(x.draftMark, { small: true }));

  out.push({ kind: "heading", level: 1, text: t.support.title });
  out.push(para(`${t.support.books}: ${s.books}`, { small: true }));
  const canons = (Object.keys(s.byCanon) as (keyof typeof s.byCanon)[])
    .filter((k) => s.byCanon[k] > 0)
    .map((k) => `${s.byCanon[k]} ${t.support.canons[k]}`);
  if (canons.length) out.push(para(canons.join(", "), { small: true }));
  out.push(
    para(
      `${t.support.sides}: ${s.sides.map((side) => (side.present ? side.title : `${side.title} — ${t.support.noPosition}`)).join("; ")}`,
      { small: true },
    ),
  );
  if (s.quotesTotal > 0)
    out.push(para(`${t.support.quotes}: ${s.quotesFound} ${t.support.of} ${s.quotesTotal}`, { small: true }));
  out.push(para(t.support.checked[s.checkedBy as keyof typeof t.support.checked] ?? s.checkedBy, { small: true }));
  out.push(para(t.support.hint, { small: true, muted: true }));

  if (topic.places.length) {
    out.push({ kind: "heading", level: 1, text: x.places });
    out.push(para(topic.places.map((p) => (p.nameAr ? `${p.name} (${p.nameAr})` : p.name)).join("; ")));
  }
  if (topic.events.length) {
    out.push({ kind: "heading", level: 1, text: x.events });
    for (const event of topic.events) out.push(para(event.title));
  }

  if (topic.main.length || topic.mainHadiths.length) {
    out.push({ kind: "heading", level: 1, text: t.texts });
    for (const passage of topic.main) {
      if (passage.before.length) {
        out.push(para(t.contextBefore, { small: true, muted: true }));
        out.push(...ayahBlocks(passage.before, true));
      }
      out.push(...ayahBlocks(passage.ayahs));
      if (passage.after.length) {
        out.push(para(t.contextAfter, { small: true, muted: true }));
        out.push(...ayahBlocks(passage.after, true));
      }
    }
    out.push(...hadithBlocks(topic.mainHadiths, x.variant));
  }

  const hasCircumstances =
    topic.circumstances || topic.circumstancesRefs.length || topic.circumstancesHadiths.length || topic.circumstancesNote;
  if (hasCircumstances) {
    out.push({ kind: "heading", level: 1, text: t.circumstances });
    for (const p of paragraphs(topic.circumstances)) out.push(para(p));
    if (topic.circumstancesRefs.length || topic.circumstancesHadiths.length) {
      out.push({ kind: "heading", level: 3, text: t.circumstancesTexts });
      out.push(...ayahBlocks(topic.circumstancesRefs), ...hadithBlocks(topic.circumstancesHadiths, x.variant));
    }
    if (topic.circumstancesNote) out.push(para(`${t.sourceNote}: ${topic.circumstancesNote}`, { small: true, muted: true }));
  }

  if (topic.versions) {
    out.push({ kind: "heading", level: 1, text: t.versions }, para(x.versionsHint, { small: true, muted: true }));
    for (const row of topic.versions.rows) {
      out.push({ kind: "heading", level: 3, text: `${t.versionsPoint}: ${row.label}` });
      row.cells.forEach((cell, i) => {
        const holder = topic.versions!.columns[i].holder;
        out.push(cell ? para(`${holder}: «${cell.quote}» (${cell.ref})`) : para(`${holder}: ${t.versionsSilent}`, { muted: true }));
      });
    }
  }

  out.push({ kind: "heading", level: 1, text: t.positions });
  if (!topic.sides.length) out.push(para(t.noPositions, { muted: true }));
  for (const side of topic.sides) {
    out.push({ kind: "heading", level: 2, text: side.title });
    for (const position of side.positions) {
      out.push({
        kind: "heading",
        level: 3,
        text: `${position.holder} — ${recognitions[position.recognition] ?? position.recognition}`,
      });
      for (const p of paragraphs(position.text)) out.push(para(p));
      out.push(...ayahBlocks(position.refs), ...hadithBlocks(position.hadiths, x.variant));
      if (position.sourceNote) out.push(para(`${t.sourceNote}: ${position.sourceNote}`, { small: true, muted: true }));
    }
  }

  if (topic.relatedRefs.length || topic.relatedHadiths.length) {
    out.push({ kind: "heading", level: 1, text: t.relatedRefs });
    out.push(...ayahBlocks(topic.relatedRefs), ...hadithBlocks(topic.relatedHadiths, x.variant));
  }
  if (topic.terms.length) {
    out.push({ kind: "heading", level: 1, text: t.terms }, para(topic.terms.map((term) => term.translation).join(", ")));
  }
  if (topic.related.length) {
    out.push({ kind: "heading", level: 1, text: t.related }, para(topic.related.map((r) => r.title).join("; ")));
  }

  out.push({ kind: "heading", level: 1, text: x.about });
  out.push(para(x.principle));
  out.push(para(`${x.fromSite}: /topics/${topic.slug}`, { small: true }));
  out.push(para(`${x.builtAt}: ${meta.builtAt}`, { small: true }));
  if (works.length) {
    out.push({ kind: "heading", level: 2, text: x.sources }, para(x.sourcesHint, { small: true, muted: true }));
    for (const w of works) out.push(para(`${w.title} — ${w.source} — ${w.license}`, { small: true }));
  }
  return out;
}
