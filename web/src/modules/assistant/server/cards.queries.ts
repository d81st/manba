import "server-only";
import { getAyahTranslations } from "@/modules/quran/server";
import type { Locale } from "@/shared/i18n";
import { around, countSources, focusCards, groupCards, pickLeads, type SectionHit } from "../assistant.compose";
import type { AnswerCard, AnswerSection, AroundAyah, SourceSelection } from "../assistant.types";
import { sourceHits, textRows } from "./hits.queries";

export type SelectionInput = { refs: { section: AnswerSection; address: string }[]; words?: string[]; all?: boolean };

// Each list of addresses as cards: a few to show at once, the rest to open.
// "words": added words of a question, whose cards go first; "all": every card
// at once, in the order given.
export async function selections(inputs: SelectionInput[], locale: Locale): Promise<SourceSelection[]> {
  const addresses = [...new Set(inputs.flatMap((i) => i.refs.map((r) => r.address)))];
  const hits = new Map((await sourceHits(await textRows(addresses), locale)).map((h) => [h.address, h]));
  const drafts = inputs.map(({ refs, words = [], all = false }) => {
    // An address that is not in the library is left out.
    const own = refs.flatMap((r): SectionHit[] => {
      const hit = hits.get(r.address);
      return hit ? [{ section: r.section, hit }] : [];
    });
    const { cards, focused } = focusCards(groupCards(own), words);
    return { counts: countSources(own.map((o) => o.hit)), focused, ...(all ? { leads: cards, more: [] } : pickLeads(cards)) };
  });
  const near = await surroundings(drafts.flatMap((d) => d.leads), locale);
  return drafts.map(({ leads, ...draft }) => ({ ...draft, leads: leads.map((card) => ({ ...card, around: near(card) })) }));
}

// The translations of the ayahs around the first cards.
async function surroundings(cards: AnswerCard[], locale: Locale) {
  const texts = await getAyahTranslations([...new Set(cards.flatMap((c) => around(c)))], locale);
  return (card: AnswerCard): AroundAyah[] => {
    const inside = new Set(card.hits.map((h) => h.address));
    return around(card).flatMap((address) => {
      const text = texts.get(address);
      return text ? [{ address, label: address.split(".").slice(1).join(":"), text, inside: inside.has(address) }] : [];
    });
  };
}
