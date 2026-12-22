import type { Messages } from "@/shared/i18n";
import type { PublicTopic } from "@/modules/topics";
import { markText } from "@/modules/translations";
import { ayahBlocks, hadithBlocks, headingsAt, note, para, sourceBlocks } from "./common.blocks";
import { paragraphs } from "./export.inline";
import type { Block, CitedWork, DocumentMeta } from "./export.types";

const quotesNote = (m: Messages) => note(`${m.translations.ofQuotes}: ${markText()}`);

// A topic as the blocks of a document, in the order of its page: the texts in
// full, the circumstances, the versions side by side, the positions of every
// side with their degree of recognition, the related places.
export function topicBody(topic: PublicTopic, m: Messages, depth = 0): Block[] {
  const t = m.topics;
  const x = m.exports;
  const recognitions = m.admin.recognitions as Record<string, string>;
  const s = topic.support;
  const h = headingsAt(depth);
  const out: Block[] = [];

  out.push(h(1, t.support.title));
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
  out.push(note(t.support.hint));

  if (topic.places.length) {
    out.push(h(1, x.places));
    out.push(para(topic.places.map((p) => (p.nameAr ? `${p.name} (${p.nameAr})` : p.name)).join("; ")));
  }
  if (topic.events.length) {
    out.push(h(1, x.events));
    for (const event of topic.events) out.push(para(event.title));
  }

  if (topic.main.length || topic.mainHadiths.length) {
    out.push(h(1, t.texts));
    for (const passage of topic.main) {
      if (passage.before.length) {
        out.push(note(t.contextBefore));
        out.push(...ayahBlocks(passage.before, true));
      }
      out.push(...ayahBlocks(passage.ayahs));
      if (passage.after.length) {
        out.push(note(t.contextAfter));
        out.push(...ayahBlocks(passage.after, true));
      }
    }
    out.push(...hadithBlocks(topic.mainHadiths, m));
  }

  const hasCircumstances =
    topic.circumstances || topic.circumstancesRefs.length || topic.circumstancesHadiths.length || topic.circumstancesNote;
  if (hasCircumstances) {
    out.push(h(1, t.circumstances));
    for (const p of paragraphs(topic.circumstances)) out.push(para(p));
    if (topic.circumstancesTranslated) out.push(quotesNote(m));
    if (topic.circumstancesRefs.length || topic.circumstancesHadiths.length) {
      out.push(h(3, t.circumstancesTexts));
      out.push(...ayahBlocks(topic.circumstancesRefs), ...hadithBlocks(topic.circumstancesHadiths, m));
    }
    if (topic.circumstancesNote) out.push(note(`${t.sourceNote}: ${topic.circumstancesNote}`));
  }

  if (topic.versions) {
    out.push(h(1, t.versions), note(x.versionsHint));
    for (const row of topic.versions.rows) {
      out.push(h(3, `${t.versionsPoint}: ${row.label}`));
      row.cells.forEach((cell, i) => {
        const holder = topic.versions!.columns[i].holder;
        out.push(cell ? para(`${holder}: «${cell.quote}» (${cell.ref})`) : para(`${holder}: ${t.versionsSilent}`, { muted: true }));
      });
    }
  }

  out.push(h(1, t.positions));
  if (!topic.sides.length) out.push(para(t.noPositions, { muted: true }));
  for (const side of topic.sides) {
    out.push(h(2, side.title));
    for (const position of side.positions) {
      out.push(h(3, `${position.holder} — ${recognitions[position.recognition] ?? position.recognition}`));
      for (const p of paragraphs(position.text)) out.push(para(p));
      if (position.quotesTranslated) out.push(quotesNote(m));
      out.push(...ayahBlocks(position.refs), ...hadithBlocks(position.hadiths, m));
      if (position.sourceNote) out.push(note(`${t.sourceNote}: ${position.sourceNote}`));
    }
  }

  if (topic.relatedRefs.length || topic.relatedHadiths.length) {
    out.push(h(1, t.relatedRefs));
    out.push(...ayahBlocks(topic.relatedRefs), ...hadithBlocks(topic.relatedHadiths, m));
  }
  if (topic.terms.length) {
    out.push(h(1, t.terms), para(topic.terms.map((term) => term.translation).join(", ")));
  }
  if (topic.related.length) {
    out.push(h(1, t.related), para(topic.related.map((r) => r.title).join("; ")));
  }
  return out;
}

// A file of one topic: its page, then what the file is and the licenses of
// the texts it quotes.
export function topicBlocks(topic: PublicTopic, meta: DocumentMeta, works: CitedWork[], m: Messages): Block[] {
  const x = m.exports;
  const out: Block[] = [{ kind: "title", text: topic.title }, para(topic.question, { muted: true })];
  if (meta.draft) out.push(para(x.draftMark, { small: true }));
  out.push(
    ...topicBody(topic, m),
    { kind: "heading", level: 1, text: x.about },
    para(x.principle),
    para(`${x.fromSite}: /topics/${topic.slug}`, { small: true }),
    para(`${x.builtAt}: ${meta.builtAt}`, { small: true }),
    ...sourceBlocks(works, m),
  );
  return out;
}
