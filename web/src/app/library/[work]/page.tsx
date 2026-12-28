import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages, plural } from "@/shared/i18n";
import { BOOKS } from "@/shared/addresses/book-query";
import { isDatabaseConfigured } from "@/shared/db";
import { HadithAttribution } from "@/modules/hadith";
import { getBookWork } from "@/modules/library/server";
import { BookSearchForm } from "@/modules/library";

const messages = getMessages();
const t = messages.library;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// Contents of a book cited by volume and page: its sections with their pages.
export default function BookContentsPage({ params }: PageProps<"/library/[work]">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/library" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.title}
        </Link>
      </nav>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{messages.hadith.loading}</p>}>
        <Contents params={params} />
      </Suspense>
    </Page>
  );
}

async function Contents({ params }: { params: PageProps<"/library/[work]">["params"] }) {
  await connection();
  const { work } = await params;
  if (!/^[a-z][a-z0-9_]*$/.test(work) || !isDatabaseConfigured()) notFound();
  const book = await getBookWork(work);
  if (!book) notFound();
  const tafsir = book.category === "tafsir";

  return (
    <>
      <SectionHead
        section="library"
        title={book.title}
        word={book.titleAr}
        lead={
          tafsir
            ? plural(book.sections.filter((s) => s.number > 0).length, t.book.surahs)
            : book.volumes.map((v) => `${t.book.volume} ${v.volume}: ${t.book.pagesShort} ${v.first}–${v.last}`).join(" · ")
        }
      >
        <BookSearchForm work={book.id} tafsir={tafsir} />
      </SectionHead>
      <p className="mt-3 max-w-3xl text-sm text-muted-foreground">{tafsir ? t.book.tafsirIntro : t.book.intro.replace("{label}", BOOKS[book.id]?.label ?? book.title)}</p>
      <h2 className="mt-6 mb-3 font-display text-xl font-semibold">
        {tafsir ? t.book.surahsTitle : t.book.sections}
      </h2>
      <ol className="mb-8 grid gap-x-8 border-t sm:grid-cols-2">
        {book.sections.map((section) => (
          <li key={section.number}>
            <Link
              href={`/library/${book.id}/s/${section.number}`}
              className="group/star flex h-full items-center gap-4 border-b py-3 text-foreground no-underline hover:bg-primary/5"
            >
              <span className="min-w-10 text-center font-display text-2xl tabular-nums text-primary">
                {tafsir && section.number === 0 ? "" : section.number}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="ar text-lg leading-[2.4]" lang="ar" translate="no" dir="rtl">
                  {section.title}
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {(tafsir
                    ? [section.number === 0 && t.book.introduction, plural(section.chapters, t.book.parts)]
                    : [
                        section.first === section.last ? section.first : `${section.first}–${section.last}`,
                        section.chapters > 0 && plural(section.chapters, t.book.chapters),
                      ]
                  )
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <HadithAttribution collection={book} />
    </>
  );
}
