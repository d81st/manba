import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { getMapData } from "@/modules/quran/server";
import { QuranMap, QuranNav } from "@/modules/quran";

const t = getMessages().quran;

export function generateMetadata(): Metadata {
  return { title: t.map.title };
}

export default function MapPage() {
  return (
    <Page>
      <SectionHead section="quranMap" title={t.map.title} lead={t.map.intro} nav={<QuranNav current="map" />} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{t.loading}</p>}>
        <MapData />
      </Suspense>
    </Page>
  );
}

async function MapData() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{t.noDatabase}</p>;
  const suras = await getMapData();
  return <QuranMap suras={suras} t={t} />;
}
