import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { requireAdmin } from "@/shared/auth/auth";
import { revisionOf } from "@/shared/forms/revision.server";
import { getPlaceForEdit } from "@/modules/sira/server";
import { PlaceForm } from "@/modules/sira";

const messages = getMessages();
const t = messages.admin.sira;

export function generateMetadata(): Metadata {
  return { title: t.places };
}

export default function EditPlacePage({ params, searchParams }: PageProps<"/admin/sira/places/[id]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/sira">← {t.back}</Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <EditPlace params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function EditPlace({ params, searchParams }: Pick<PageProps<"/admin/sira/places/[id]">, "params" | "searchParams">) {
  await connection();
  await requireAdmin();
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  // Read before the record: a save in between shows as a conflict, not as a loss.
  const revision = await revisionOf("place", Number(raw));
  const place = await getPlaceForEdit(Number(raw));
  if (!place) notFound();
  const saved = (await searchParams).saved === "1";
  const { id, ...initial } = place;
  return (
    <>
      <h1 className="mt-3 text-2xl font-semibold">{place.name}</h1>
      <PlaceForm key={id} id={id} initial={initial} revision={revision} saved={saved} messages={messages} />
    </>
  );
}
