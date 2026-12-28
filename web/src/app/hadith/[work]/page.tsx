import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages, plural } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { getCollection } from "@/modules/hadith/server";
import { HadithAttribution, HadithSearchForm } from "@/modules/hadith";

const messages = getMessages();
const t = messages.hadith;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function CollectionPage({ params }: PageProps<"/hadith/[work]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/hadith" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.title}
        </Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{t.loading}</p>}>
        <CollectionBooks params={params} />
      </Suspense>
    </Page>
  );
}

async function CollectionBooks({ params }: { params: PageProps<"/hadith/[work]">["params"] }) {
  await connection();
  const { work } = await params;
  if (!/^[a-z][a-z0-9_]*$/.test(work) || !isDatabaseConfigured()) notFound();
  const collection = await getCollection(work);
  if (!collection) notFound();

  return (
    <>
      <SectionHead
        section="hadith"
        title={collection.title}
        word={collection.titleAr}
        lead={
          <>
            {plural(collection.hadiths, t.hadiths)}
            {collection.narrations !== null && (
              <span title={t.narrationsHint}> · {plural(collection.narrations, t.narrations)}</span>
            )}
            {collection.translation && <> · {t.translation.translated.replace("{count}", String(collection.translation.count))}</>}
          </>
        }
      >
        <HadithSearchForm work={collection.id} />
      </SectionHead>
      <h2 className="mt-6 mb-3 font-display text-xl font-semibold">{t.books}</h2>
      <ol className="mb-8 grid gap-x-8 border-t sm:grid-cols-2">
        {collection.books.map((book) => (
          <li key={book.number}>
            <Link
              href={`/hadith/${collection.id}/book/${book.number}`}
              className="group/star flex h-full items-center gap-4 border-b py-3 text-foreground no-underline hover:bg-primary/5"
            >
              <span className="min-w-10 text-center font-display text-2xl tabular-nums text-primary">
                {book.number === 0 ? "" : book.number}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="ar text-lg leading-[2.4]" lang="ar" translate="no" dir="rtl">
                  {book.title}
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {[
                    book.number === 0 && t.preface,
                    book.first !== null && `${t.numbers} ${book.first}–${book.last}`,
                    book.hadiths > 0 && plural(book.hadiths, t.hadiths),
                    book.narrations !== null && plural(book.narrations, t.narrations),
                    book.translated > 0 && t.translation.translated.replace("{count}", String(book.translated)),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <HadithAttribution collection={collection} />
    </>
  );
}
