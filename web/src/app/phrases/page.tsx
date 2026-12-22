import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PhrasesDeck } from "@/modules/phrases";
import { listPhrases } from "@/modules/phrases/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";
import { SectionHead } from "@/shared/layout/section-head";

const messages = getMessages();
const t = messages.phrases;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// «Откуда эта фраза?» (docs/PLAN.md, migration 122).
export default function PhrasesPage() {
  return (
    <Page>
      <SectionHead section="phrases" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Phrases />
      </Suspense>
    </Page>
  );
}

async function Phrases() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="text-destructive">{messages.quran.noDatabase}</p>;
  const phrases = await listPhrases((await getSession())?.role === "admin");
  if (phrases.length === 0) return <p className="text-muted-foreground">{t.empty}</p>;
  // The addresses stay on the server: the page does not give them away.
  return <PhrasesDeck phrases={phrases} />;
}
