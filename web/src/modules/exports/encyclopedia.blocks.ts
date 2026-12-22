import type { PublicTerm } from "@/modules/glossary";
import type { HistoryEvent } from "@/modules/history";
import type { PublicParallel } from "@/modules/origins";
import type { SiraData } from "@/modules/sira";
import type { PublicTopic } from "@/modules/topics";
import type { Messages } from "@/shared/i18n";
import { note, para, sourceBlocks } from "./common.blocks";
import type { Block, CitedWork, DocumentMeta } from "./export.types";
import { parallelBody } from "./parallel.blocks";
import { termBody } from "./term.blocks";
import { historyBody, siraBody } from "./timeline.blocks";
import { topicBody } from "./topic.blocks";

export type EncyclopediaData = {
  topics: PublicTopic[]; // in the order of their pages
  terms: PublicTerm[];
  sira: SiraData;
  history: HistoryEvent[];
  parallels: PublicParallel[];
};

// A part of the book: its name, the introduction of the section of the site,
// and what stands in it. Level 1 is a part, level 2 a topic or a term (both
// in the contents), the sections of a topic go deeper.
type Part = { title: string; intro: string; body: Block[] };

function topicsOf(data: EncyclopediaData, category: string, m: Messages): Block[] {
  return data.topics
    .filter((topic) => topic.category === category)
    .flatMap((topic): Block[] => [
      { kind: "heading", level: 2, text: topic.title },
      para(topic.question, { muted: true }),
      ...topicBody(topic, m, 2),
    ]);
}

function partsOf(data: EncyclopediaData, m: Messages): Part[] {
  const topics = (category: string) => topicsOf(data, category, m);
  return [
    { title: m.topics.title, intro: m.topics.intro, body: topics("general") },
    { title: m.home.sections.hardTopics, intro: m.home.hints.hardTopics, body: topics("hard") },
    { title: m.quranText.title, intro: m.quranText.intro, body: topics("quran_text") },
    { title: m.sira.title, intro: "", body: [...topics("sira"), ...siraBody(data.sira, m, 1)] },
    { title: m.cities.title, intro: m.cities.intro, body: topics("cities") },
    { title: m.history.title, intro: m.history.intro, body: historyBody(data.history, m, 1) },
    {
      title: m.origins.title,
      intro: m.origins.intro,
      body: data.parallels.flatMap((p): Block[] => [{ kind: "heading", level: 2, text: p.title }, ...parallelBody(p, m, 2)]),
    },
    { title: m.origins.testimonies, intro: m.origins.testimoniesHint, body: topics("testimony") },
    // The historical contribution and the disputed claims are never mixed.
    { title: `${m.science.title}: ${m.science.history}`, intro: m.science.historyHint, body: topics("science") },
    { title: `${m.science.title}: ${m.science.claims}`, intro: m.science.claimsHint, body: topics("science_claims") },
    {
      title: m.glossary.title,
      intro: m.glossary.intro,
      body: data.terms.flatMap((term): Block[] => [
        { kind: "heading", level: 2, text: term.translation },
        ...termBody(term, m, 2),
      ]),
    },
  ];
}

// «Энциклопедия целиком»: everything published in the sections the author
// chose (docs/PLAN.md, 21.12.2026), in one book. A part with nothing
// published yet is left out.
export function encyclopediaBlocks(data: EncyclopediaData, meta: DocumentMeta, works: CitedWork[], m: Messages): Block[] {
  const x = m.exports;
  const parts = partsOf(data, m).filter((part) => part.body.length > 0);
  return [
    { kind: "title", text: meta.title },
    para(x.wholePrinciple),
    note(x.wholeScope),
    para(`${x.builtAt}: ${meta.builtAt}`, { small: true }),
    { kind: "contents", title: x.contents },
    ...parts.flatMap((part): Block[] => [
      { kind: "pageBreak" },
      { kind: "heading", level: 1, text: part.title },
      ...(part.intro ? [para(part.intro, { muted: true })] : []),
      ...part.body,
    ]),
    { kind: "pageBreak" },
    ...sourceBlocks(works, m, 1),
  ];
}
