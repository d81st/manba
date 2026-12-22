// Putting an answer together from its addresses (migration 118): neighbouring
// ayahs become one card, a few cards go first, the rest wait behind a button.
// No database here, so everything is unit-tested.
import { plainKey } from "@/shared/text/plain-key";
import type { AnswerCard, AnswerCounts, AnswerSection, SourceHit } from "./assistant.types";

export type SectionHit = { section: AnswerSection; hit: SourceHit };

const isAyah = (address: string) => address.startsWith("quran.");
const ayahOf = (address: string) => address.split(".").slice(1).map(Number);

// "112:1", "112:2", "112:3" in one section are read together.
export function groupCards(refs: SectionHit[]): AnswerCard[] {
  const cards: AnswerCard[] = [];
  for (const { section, hit } of refs) {
    const card = cards.at(-1);
    const last = card?.hits.at(-1);
    if (card && last && card.section === section && isAyah(hit.address) && isAyah(last.address)) {
      const [sura, ayah] = ayahOf(hit.address);
      const [lastSura, lastAyah] = ayahOf(last.address);
      if (sura === lastSura && ayah === lastAyah + 1) {
        card.hits.push(hit);
        const [, from] = ayahOf(card.hits[0].address);
        card.label = `${sura}:${from}–${ayah}`;
        continue;
      }
    }
    cards.push({ section, label: hit.label, hits: [hit] });
  }
  return cards;
}

const work = (card: AnswerCard) => card.hits[0].address.split(".")[0];
const translated = (card: AnswerCard) => card.hits.some((h) => h.translation || h.hadithTranslation);

// The words the reader added to a known question ("а для женщин?"): the cards
// that have them go first.
export function focusCards(cards: AnswerCard[], stems: string[]) {
  const words = stems.filter((s) => s.length >= 4);
  if (words.length === 0) return { cards, focused: false };
  const has = (card: AnswerCard) =>
    card.hits.some((h) =>
      plainKey(h.translation ?? h.hadithTranslation?.text ?? "")
        .split(" ")
        .some((w) => words.some((s) => w.startsWith(s))),
    );
  const first = cards.filter(has);
  if (first.length === 0 || first.length === cards.length) return { cards, focused: false };
  return { cards: [...first, ...cards.filter((c) => !first.includes(c))], focused: true };
}

const LEADS = 5;

// The cards shown at once: two places of the Quran, a hadith of each side
// (one with a translation if there is one), and always a condition or an
// exception when the answer has any, so that a harsh text never stands alone.
export function pickLeads(cards: AnswerCard[]): { leads: AnswerCard[]; more: AnswerCard[] } {
  const direct = cards.filter((c) => c.section === "direct");
  const picked = new Set<AnswerCard>();
  const take = (list: AnswerCard[], n: number) => list.slice(0, n).forEach((c) => picked.add(c));
  const hadith = (side: string) =>
    direct.filter((c) => work(c) !== "quran" && c.hits[0].canon === side).sort((a, b) => Number(translated(b)) - Number(translated(a)));
  take(direct.filter((c) => work(c) === "quran"), 2);
  take(hadith("sunni"), 1);
  take(hadith("shia"), 1);
  take(cards.filter((c) => c.section === "limits"), 1);
  for (const card of [...direct, ...cards]) {
    if (picked.size >= Math.min(3, LEADS)) break;
    picked.add(card);
  }
  return { leads: cards.filter((c) => picked.has(c)), more: cards.filter((c) => !picked.has(c)) };
}

export function countSources(hits: SourceHit[]): AnswerCounts {
  const quran = hits.filter((h) => isAyah(h.address)).length;
  return {
    quran,
    hadith: hits.length - quran,
    sunni: hits.filter((h) => h.canon === "sunni").length,
    shia: hits.filter((h) => h.canon === "shia").length,
  };
}

// The ayahs around a card: two before and two after.
export function around(card: AnswerCard, size = 2) {
  if (work(card) !== "quran") return [];
  const [sura, from] = ayahOf(card.hits[0].address);
  const [, to] = ayahOf(card.hits.at(-1)!.address);
  const list: string[] = [];
  for (let ayah = Math.max(1, from - size); ayah <= to + size; ayah++) list.push(`quran.${sura}.${ayah}`);
  return list;
}
