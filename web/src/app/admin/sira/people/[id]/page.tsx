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
import { getPersonForEdit, listChoices } from "@/modules/sira/server";
import { PersonForm, type PersonRelationInput } from "@/modules/sira";

const messages = getMessages();
const t = messages.admin.sira;

export function generateMetadata(): Metadata {
  return { title: t.people };
}

export default function EditPersonPage({ params, searchParams }: PageProps<"/admin/sira/people/[id]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/sira">← {t.back}</Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <EditPerson params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function EditPerson({ params, searchParams }: Pick<PageProps<"/admin/sira/people/[id]">, "params" | "searchParams">) {
  await connection();
  await requireAdmin();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  // Read before the record: a save in between shows as a conflict, not as a loss.
  const revision = await revisionOf("sira_person", Number(raw));
  const person = await getPersonForEdit(Number(raw));
  if (!person) notFound();
  const choices = await listChoices();
  const saved = (await searchParams).saved === "1";
  const { id, relations, forms, ...rest } = person;
  const initial = {
    ...rest,
    forms: forms.join("\n"),
    relations: relations.map(({ address, ...r }) => ({
      ...r,
      kind: r.kind as PersonRelationInput["kind"],
      status: r.status as PersonRelationInput["status"],
      ref: formatBookRef(address),
    })),
  };
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{person.name}</h1>
        <StatusBadge status={person.status} />
        <PreviewLink href="/sira/people" className="text-sm">
          {t.preview}
        </PreviewLink>
      </div>
      <PersonForm key={`${id}-${person.status}`} id={id} initial={initial} revision={revision} people={choices.people} topics={choices.topics} saved={saved} messages={messages} />
    </>
  );
}
