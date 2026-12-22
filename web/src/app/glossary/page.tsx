import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { listPublishedTerms } from "@/modules/glossary/server";
import { GlossaryList } from "@/modules/glossary";

const t = getMessages().glossary;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function GlossaryPage() {
  return (
    <Page>
      <SectionHead section="glossary" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Terms />
      </Suspense>
    </Page>
  );
}

async function Terms() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{getMessages().quran.noDatabase}</p>;
  const terms = await listPublishedTerms();
  return <GlossaryList terms={terms} t={t} />;
}
