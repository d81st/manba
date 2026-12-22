import type { PublicTerm } from "@/modules/glossary";
import type { Messages } from "@/shared/i18n";
import { ayahBlocks, hadithBlocks, headingsAt, note, para } from "./common.blocks";
import { paragraphs } from "./export.inline";
import type { Block } from "./export.types";

// A term of the glossary in the order of its page: the short and the detailed
// explanation, the examples from the sources, how schools understand it.
export function termBody(term: PublicTerm, m: Messages, depth = 0): Block[] {
  const t = m.glossary;
  const h = headingsAt(depth);
  const recognitions = m.admin.recognitions as Record<string, string>;
  const kinds = m.admin.relationKinds as Record<string, string>;
  const out: Block[] = [para(`${term.arabic} — ${term.transliteration}`), para(term.short)];

  for (const p of paragraphs(term.detail)) out.push(para(p));
  if (term.refs.length || term.hadiths.length)
    out.push(h(1, t.examples), ...ayahBlocks(term.refs), ...hadithBlocks(term.hadiths, m));

  if (term.definitions.length) out.push(h(1, t.definitions));
  for (const d of term.definitions) {
    out.push(h(2, `${d.holder} — ${recognitions[d.recognition] ?? d.recognition}`));
    for (const p of paragraphs(d.text)) out.push(para(p));
    out.push(...ayahBlocks(d.refs), ...hadithBlocks(d.hadiths, m));
    if (d.sourceNote) out.push(note(`${t.sourceNote}: ${d.sourceNote}`));
  }
  if (term.related.length)
    out.push(note(`${t.related}: ${term.related.map((r) => `${r.translation} (${kinds[r.kind] ?? r.kind})`).join(", ")}`));
  return out;
}
