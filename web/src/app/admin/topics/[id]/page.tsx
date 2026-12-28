import { ClipboardCheck, ExternalLink, FileDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { Badge } from "@/shared/ui/badge";
import { getMessages } from "@/shared/i18n";
import { requireAdmin } from "@/shared/auth/auth";
import { revisionOf, revisionsOf } from "@/shared/forms/revision.server";
import { TopicChecklistForm, TopicForm, VersionPointsEditor } from "@/modules/topics";
import {
  getTopicForEdit,
  listEventLinksForEdit,
  listPlaceLinksForEdit,
  listSides,
  listTopicChoices,
  listVersionPointsForEdit,
  saveTopicEventsAction,
  saveTopicPlacesAction,
} from "@/modules/topics/server";
import { PreviewLink } from "../../preview-link";
import { StatusBadge } from "../../status-badge";
import { listTermChoices } from "@/modules/glossary/server";
import { listChoices } from "@/modules/sira/server";

const x = getMessages().exports;
const t = getMessages().admin;

export function generateMetadata(): Metadata {
  return { title: t.topics.editTitle };
}

export default function EditTopicPage({ params, searchParams }: PageProps<"/admin/topics/[id]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/topics">← {t.topics.title}</Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <EditTopic params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function EditTopic({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/topics/[id]">["params"];
  searchParams: PageProps<"/admin/topics/[id]">["searchParams"];
}) {
  await connection();
  await requireAdmin();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  // Read before the record: a save in between shows as a conflict, not as a loss.
  const [revision, eventsRevision, placesRevision, pointRevisions] = await Promise.all([
    revisionOf("topic", Number(raw)),
    revisionOf("topic_sira_events", Number(raw)),
    revisionOf("topic_places", Number(raw)),
    revisionsOf("topic_version_point"),
  ]);
  const topic = await getTopicForEdit(Number(raw));
  if (!topic) notFound();
  const [sides, terms, topics, choices, versions, eventLinks, placeLinks] = await Promise.all([
    listSides(),
    listTermChoices(),
    listTopicChoices(),
    listChoices(),
    listVersionPointsForEdit(topic.id),
    listEventLinksForEdit(topic.id),
    listPlaceLinksForEdit(topic.id),
  ]);
  const saved = (await searchParams).saved === "1";
  const { id, ...initial } = topic;

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{topic.title}</h1>
        {topic.category === "hard" && <Badge variant="secondary">{t.categories.hard}</Badge>}
        <StatusBadge status={topic.status} />
        <PreviewLink href={`/topics/${topic.slug}`} className="inline-flex items-center gap-1 text-sm">
          <ExternalLink className="size-4" />
          {t.topics.view}
        </PreviewLink>
        <a href={`/topics/${topic.slug}/word?drafts=1`} title={x.wordDraftHint} className="inline-flex items-center gap-1 text-sm">
          <FileDown className="size-4" />
          {x.wordDraft}
        </a>
        {topic.status !== "published" && topic.status !== "retired" && (
          <Link href={`/admin/review/${topic.id}`} className="inline-flex items-center gap-1 text-sm">
            <ClipboardCheck className="size-4" />
            {t.review.title}
          </Link>
        )}
      </div>
      <TopicForm
        key={`${id}-${topic.status}`}
        id={id}
        initial={initial}
        revision={revision}
        sides={sides}
        places={choices.places}
        termChoices={terms}
        topicChoices={topics.filter((choice) => choice.id !== id)}
        saved={saved}
        t={t}
      />
      <TopicChecklistForm
        id="events"
        draftName={`topic_sira_events:${id}`}
        revision={eventsRevision}
        linked={eventLinks.linked}
        items={eventLinks.events}
        action={saveTopicEventsAction.bind(null, id)}
        t={t.topicEvents}
      />
      <TopicChecklistForm
        id="places"
        draftName={`topic_places:${id}`}
        revision={placesRevision}
        linked={placeLinks.linked}
        items={placeLinks.places}
        action={saveTopicPlacesAction.bind(null, id)}
        t={t.topicPlaces}
      />
      <VersionPointsEditor
        topicId={id}
        points={versions.points.map((point) => ({ ...point, revision: pointRevisions[point.id] ?? "0" }))}
        holders={versions.holders}
        t={t.versions}
      />
    </>
  );
}
