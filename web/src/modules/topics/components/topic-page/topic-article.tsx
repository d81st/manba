import { getMessages, plural } from "@/shared/i18n";
import { Reveal } from "@/shared/ui/reveal";
import { SectionHead } from "@/shared/layout/section-head";
import type { SectionName } from "@/shared/layout/section-look";
import type { GraphData } from "@/shared/graph/graph.types";
import type { PublicTopic, TopicPlace } from "../../topic.types";
import { TopicBadge } from "../topic-badges";
import { CircumstancesSection } from "./circumstances-section";
import { TopicContents } from "./contents";
import { MainTexts } from "./main-texts";
import { PlaceSection } from "./place-section";
import { PositionsSection } from "./positions-section";
import { LinksSection, RelatedRefsSection } from "./related-sections";
import { TopicSchema } from "./topic-schema";
import { VersionsSection } from "./versions-section";
import { SupportSection } from "./support-section";
import { MapSection } from "./map-section";
import { type PublicVideo, VideoList } from "@/modules/videos";
import { TopicTimeline } from "@/modules/sira";

const t = getMessages().topics;
const videosTitle = getMessages().videos.title;

// A topic of a section has the look of that section.
const LOOK_OF: Record<string, SectionName> = {
  quran_text: "quranText",
  sira: "sira",
  cities: "cities",
  testimony: "origins",
  science: "science",
  science_claims: "science",
};

// A published topic: the texts in full, their circumstances, the positions of
// all sides, related places, videos and links. Data comes from the page.
export function TopicArticle({
  topic,
  place,
  videos,
  schema,
  notice,
  download,
  preview = false,
}: {
  preview?: boolean;
  topic: PublicTopic;
  place: TopicPlace | null;
  videos: PublicVideo[];
  schema?: GraphData;
  notice?: React.ReactNode;
  // Files of the topic to download (Word), given by the page.
  download?: React.ReactNode;
}) {
  return (
    // The page's own contents stand on the right of the text on a wide screen
    // (the left belongs to the tree of the site); on a narrow one, a strip above it.
    <div className="mt-3 xl:grid xl:grid-cols-[minmax(0,1fr)_13rem] xl:items-start xl:gap-8">
      <div className="xl:sticky xl:top-4 xl:order-last">
        <TopicContents topic={topic} hasVideos={videos.length > 0} />
      </div>
      <article id="top" className="min-w-0 scroll-mt-4 space-y-8">
        {notice}
        <SectionHead section={LOOK_OF[topic.category] ?? "topics"} title={topic.title} nav={<TopicBadge category={topic.category} linked />}>
          <p className="mt-3 max-w-3xl font-display text-xl leading-relaxed">{topic.question}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t.reading}</p>
          {download && <div className="flex flex-wrap gap-2 pt-3">{download}</div>}
        </SectionHead>
        <SupportSection support={topic.support} />
        {schema && <TopicSchema data={schema} />}
        {place && <PlaceSection place={place} />}
        {topic.places.length > 0 && <MapSection places={topic.places} />}
        {topic.events.length > 0 && <TopicTimeline events={topic.events} suffix={preview ? "?drafts=1" : ""} />}
        <MainTexts topic={topic} />
        <CircumstancesSection topic={topic} />
        {topic.versions && <VersionsSection versions={topic.versions} />}
        <PositionsSection sides={topic.sides} />
        <RelatedRefsSection topic={topic} />
        {videos.length > 0 && (
          <Reveal id="videos" title={videosTitle} count={plural(videos.length, t.counts.videos)}>
            <VideoList videos={videos} bare />
          </Reveal>
        )}
        <LinksSection topic={topic} />
      </article>
    </div>
  );
}
