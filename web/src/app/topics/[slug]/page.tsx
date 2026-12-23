import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { activeLocale, getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { isPreview } from "@/shared/auth/preview";
import { TopicArticle, topicGraph } from "@/modules/topics";
import { getPublishedTopic, getTopicPlace } from "@/modules/topics/server";
import { videosForTopic } from "@/modules/videos/server";
import { PreviewNote } from "@/shared/layout/preview";
import { DownloadLink, PdfLink } from "@/modules/exports";
import { getPdfInfo, topicPdfName } from "@/modules/exports/server";

const t = getMessages().topics;
const x = getMessages().exports;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function TopicPage({ params, searchParams }: PageProps<"/topics/[slug]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/topics" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.back}
        </Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Topic params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Topic({ params, searchParams }: Pick<PageProps<"/topics/[slug]">, "params" | "searchParams">) {
  await connection();
  const { slug } = await params;
  const preview = await isPreview(await searchParams);
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) notFound();
  const topic = await getPublishedTopic(slug, activeLocale(), preview);
  if (!topic) notFound();
  const [place, videos, pdf] = await Promise.all([
    topic.place ? getTopicPlace(topic.place) : null,
    videosForTopic(slug),
    getPdfInfo(topicPdfName(slug)),
  ]);
  return (
    <TopicArticle
      topic={topic}
      place={place}
      videos={videos}
      schema={topicGraph(topic)}
      notice={<PreviewNote preview={preview && topic.status !== "published"} />}
      download={
        preview && topic.status !== "published" ? (
          <DownloadLink href={`/topics/${slug}/word?drafts=1`} label={x.wordDraft} hint={x.wordDraftHint} />
        ) : (
          <>
            <DownloadLink href={`/topics/${slug}/word`} label={x.word} hint={x.wordHint} />
            {pdf && <PdfLink href={`/topics/${slug}/pdf`} label={x.pdf} file={pdf} />}
            <DownloadLink href={`/topics/${slug}/epub`} label={x.epub} hint={x.epubHint} />
          </>
        )
      }
      preview={preview}
    />
  );
}
