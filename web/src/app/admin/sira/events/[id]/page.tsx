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
import { PreviewLink } from "../../../preview-link";
import { StatusBadge } from "../../../status-badge";
import { getEventForEdit, listChoices } from "@/modules/sira/server";
import { EventForm } from "@/modules/sira";

const messages = getMessages();
const t = messages.admin.sira;

export function generateMetadata(): Metadata {
  return { title: t.events };
}

export default function EditEventPage({ params, searchParams }: PageProps<"/admin/sira/events/[id]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/sira">← {t.back}</Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <EditEvent params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function EditEvent({ params, searchParams }: Pick<PageProps<"/admin/sira/events/[id]">, "params" | "searchParams">) {
  await connection();
  await requireAdmin();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  // Read before the record: a save in between shows as a conflict, not as a loss.
  const revision = await revisionOf("sira_event", Number(raw));
  const event = await getEventForEdit(Number(raw));
  if (!event) notFound();
  const choices = await listChoices();
  const saved = (await searchParams).saved === "1";
  const { id, dates, ...rest } = event;
  const initial = { ...rest, dates: dates.map(({ address, ...d }) => ({ ...d, ref: formatBookRef(address) })) };
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        <StatusBadge status={event.status} />
        <PreviewLink href={`/sira/events/${event.slug}`} className="text-sm">
          {t.preview}
        </PreviewLink>
      </div>
      <EventForm key={`${id}-${event.status}`} id={id} initial={initial} revision={revision} places={choices.places} topics={choices.topics} saved={saved} messages={messages} />
    </>
  );
}
