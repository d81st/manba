import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { GalaxyView } from "@/modules/galaxy";
import { getGalaxy } from "@/modules/galaxy/server";
import { isDatabaseConfigured } from "@/shared/db";
import { getMessages } from "@/shared/i18n";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";

const messages = getMessages();
const t = messages.galaxy;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function GalaxyPage({ searchParams }: PageProps<"/galaxy">) {
  return (
    <Page>
      <SectionHead section="galaxy" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{t.loading}</p>}>
        <GalaxyContent searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function GalaxyContent({ searchParams }: { searchParams: PageProps<"/galaxy">["searchParams"] }) {
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const [{ view }, data] = await Promise.all([searchParams, getGalaxy()]);
  if (data.items.length === 0) return <p className="mt-6 text-muted-foreground">{t.empty}</p>;
  return <GalaxyView data={data} initialView={view === "3d" ? "3d" : "2d"} />;
}
