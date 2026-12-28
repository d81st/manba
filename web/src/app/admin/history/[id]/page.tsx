import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { requireAdmin } from "@/shared/auth/auth";
import { revisionOf } from "@/shared/forms/revision.server";
import { formatBookRef } from "@/shared/addresses/book-query";
import { PreviewLink } from "../../preview-link";
import { StatusBadge } from "../../status-badge";
import { getHistoryEventForEdit, listHistoryTopics } from "@/modules/history/server";
import { HistoryEventForm, type HistoryLayer } from "@/modules/history";

const messages = getMessages();
const t = messages.admin.history;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function EditHistoryEventPage({ params, searchParams }: PageProps<"/admin/history/[id]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/history">← {t.back}</Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <EditEvent params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function EditEvent({ params, searchParams }: Pick<PageProps<"/admin/history/[id]">, "params" | "searchParams">) {
  await connection();
  await requireAdmin();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  // Read before the record: a save in between shows as a conflict, not as a loss.
  const revision = await revisionOf("history_event", Number(raw));
  const event = await getHistoryEventForEdit(Number(raw));
  if (!event) notFound();
  const topics = await listHistoryTopics();
  const saved = (await searchParams).saved === "1";
  const { id, dates, ...rest } = event;
  const initial = {
    ...rest,
    layer: rest.layer as HistoryLayer,
    dates: dates.map(({ address, ...d }) => ({ ...d, ref: formatBookRef(address) })),
  };
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        <StatusBadge status={event.status} />
        <PreviewLink href={`/history#${event.slug}`} className="text-sm">
          {t.preview}
        </PreviewLink>
      </div>
      <HistoryEventForm key={`${id}-${event.status}`} id={id} initial={initial} revision={revision} topics={topics} saved={saved} messages={messages} />
    </>
  );
}
