import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { WholeDownload } from "@/modules/exports";
import { WholePdfLink } from "@/modules/exports/server";
import { filterTopics, listFilterOf, TopicList } from "@/modules/topics";
import { listPublishedTopics } from "@/modules/topics/server";

const messages = getMessages();
const t = messages.topics;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function TopicsPage({ searchParams }: PageProps<"/topics">) {
  return (
    <Page>
      <SectionHead section="topics" title={t.title} lead={t.intro} />
      <WholeDownload
        pdf={
          <Suspense fallback={null}>
            <WholePdfLink />
          </Suspense>
        }
      />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Topics searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Topics({ searchParams }: { searchParams: PageProps<"/topics">["searchParams"] }) {
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const filter = listFilterOf((await searchParams).category);
  const topics = filterTopics(await listPublishedTopics(), filter);
  return <TopicList topics={topics} active={filter} />;
}
