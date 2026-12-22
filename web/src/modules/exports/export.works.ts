import type { PublicTerm } from "@/modules/glossary";
import type { HistoryEvent } from "@/modules/history";
import type { PublicParallel, RefItem } from "@/modules/origins";
import type { SiraData } from "@/modules/sira";
import type { PublicTopic } from "@/modules/topics";

// The ids of the works whose texts stand in a document ("quran", "bukhari"):
// their licenses are listed at its end.

type Addressed = { address: string };
const work = (item: Addressed) => item.address.split(".")[0];

export function worksOfTopic(topic: PublicTopic): string[] {
  return [
    ...topic.main.flatMap((p) => p.ayahs),
    ...topic.mainHadiths,
    ...topic.circumstancesRefs,
    ...topic.circumstancesHadiths,
    ...topic.relatedRefs,
    ...topic.relatedHadiths,
    ...topic.sides.flatMap((side) => side.positions.flatMap((p) => [...p.refs, ...p.hadiths])),
  ].map(work);
}

export function worksOfTerm(term: PublicTerm): string[] {
  return [...term.refs, ...term.hadiths, ...term.definitions.flatMap((d) => [...d.refs, ...d.hadiths])].map(work);
}

export function worksOfParallel(p: PublicParallel): string[] {
  const addressed = (item: RefItem): Addressed[] =>
    item.kind === "external" ? item.verses : [item.kind === "hadith" ? item.ref : item];
  return [p.islamItems, p.externalItems, p.basisItems, p.traditionItems, p.researchItems].flat().flatMap(addressed).map(work);
}

export function worksOfDates(sira: SiraData, history: HistoryEvent[]): string[] {
  return [...sira.events.flatMap((e) => e.dates), ...sira.relations, ...history.flatMap((e) => e.dates)].map(work);
}
