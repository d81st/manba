import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PathsList } from "@/modules/paths";
import { listPaths } from "@/modules/paths/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";
import { SectionHead } from "@/shared/layout/section-head";

const messages = getMessages();
const t = messages.paths;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// «Путь за 5 минут» (docs/PLAN.md, migration 123).
export default function PathsPage() {
  return (
    <Page>
      <SectionHead section="paths" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Paths />
      </Suspense>
    </Page>
  );
}

async function Paths() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="text-destructive">{messages.quran.noDatabase}</p>;
  const paths = await listPaths(activeLocale(), (await getSession())?.role === "admin");
  if (paths.length === 0) return <p className="text-muted-foreground">{t.empty}</p>;
  return <PathsList paths={paths} />;
}
