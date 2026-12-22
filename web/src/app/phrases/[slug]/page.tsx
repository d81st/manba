import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ORIGINS, PhraseAnswer, PhraseQuestion } from "@/modules/phrases";
import { getPhrase } from "@/modules/phrases/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { RememberGuess } from "@/shared/guess/guess-deck";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";

const t = getMessages().phrases;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function PhrasePage({ params, searchParams }: PageProps<"/phrases/[slug]">) {
  return (
    <Page>
      <nav className="mt-6 mb-4 text-sm">
        <Link href="/phrases" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.all}
        </Link>
      </nav>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <OnePhrase params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

// Without a guess, the phrase and the three buttons; with one (?guess=…), the
// answer and the whole passage.
async function OnePhrase({ params, searchParams }: Pick<PageProps<"/phrases/[slug]">, "params" | "searchParams">) {
  await connection();
  const { slug } = await params;
  const { guess } = await searchParams;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) notFound();
  const phrase = await getPhrase(slug, activeLocale(), (await getSession())?.role === "admin");
  if (!phrase) notFound();
  if (!guess) {
    return <PhraseQuestion phrase={phrase} heading="h1" label={t.number.replace("{n}", String(phrase.place)).replace("{total}", String(phrase.total))} />;
  }
  const chosen = ORIGINS.find((v) => v === guess) ?? null;
  return (
    <>
      {chosen && <RememberGuess game="phrases" slug={phrase.slug} right={chosen === phrase.origin} />}
      <PhraseAnswer phrase={phrase} guess={chosen} />
    </>
  );
}
