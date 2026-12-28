import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { StarNumber } from "@/shared/ui/motif";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { listSuras } from "@/modules/quran/server";
import { QuranNav, SearchForm, SuraLength, SuraMeta } from "@/modules/quran";

const t = getMessages().quran;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function QuranPage() {
  return (
    <Page>
      <SectionHead section="quran" title={t.title} lead={t.subtitle} nav={<QuranNav current="list" />}>
        <SearchForm />
        <p className="text-sm text-muted-foreground">{t.placeNote}</p>
      </SectionHead>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{t.loading}</p>}>
        <SuraList />
      </Suspense>
    </Page>
  );
}

async function SuraList() {
  // Read the database at request time only, never during the build.
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{t.noDatabase}</p>;
  const suras = await listSuras();

  return (
    <ol className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {suras.map((sura) => (
        <li key={sura.number}>
          <Link
            href={`/quran/${sura.number}`}
            className="group/star flex h-full items-center gap-3 border-b py-3 text-foreground no-underline"
          >
            <StarNumber>{sura.number}</StarNumber>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-[0.95rem]">
              <span className="font-medium group-hover/star:text-primary">{sura.names.translit}</span>
              <SuraMeta sura={sura} showBasis={false} className="text-xs" />
              <SuraLength sura={sura} />
            </span>
            <span className="quran text-2xl leading-relaxed" lang="ar" translate="no" dir="rtl">
              {sura.names.ar}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
