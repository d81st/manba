import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { PlaceRail } from "@/shared/layout/place-rail";
import { ScrollToHash } from "@/shared/layout/scroll-to-hash";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { VerseLine } from "@/shared/content/verse-line";
import { HadithAttribution, HadithTranslation } from "@/modules/hadith";
import { getHadithTranslations } from "@/modules/hadith/server";
import { getBookSection, getBookWork } from "@/modules/library/server";
import { BookSearchForm, sectionHref } from "@/modules/library";
import { DebateMentions } from "@/modules/debates";
import { debatesForAddresses } from "@/modules/debates/server";

const messages = getMessages();
const t = messages.library;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function BookSectionPage({ params, searchParams }: PageProps<"/library/[work]/s/[section]">) {
  return (
    <Page>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">{messages.hadith.loading}</p>}>
        <SectionText params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

// Paragraphs of the source, separated by a blank line.
function ArabicText({ text }: { text: string }) {
  return (
    <div className="flex-1" lang="ar" translate="no" dir="rtl">
      {text.split(/\n\s*\n/).map((paragraph, i) => (
        <p key={i} className="ar text-[1.3rem] leading-[2.1] sm:text-[1.4rem]">
          <VerseLine text={paragraph} />
        </p>
      ))}
    </div>
  );
}

async function SectionText({
  params,
  searchParams,
}: {
  params: PageProps<"/library/[work]/s/[section]">["params"];
  searchParams: PageProps<"/library/[work]/s/[section]">["searchParams"];
}) {
  await connection();
  const [{ work, section: raw }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const page = typeof rawPage === "string" && /^\d{1,3}$/.test(rawPage) ? Number(rawPage) : 1;
  if (!/^[a-z][a-z0-9_]*$/.test(work) || !/^\d{1,4}$/.test(raw) || !isDatabaseConfigured()) notFound();
  const [book, section] = await Promise.all([getBookWork(work), getBookSection(work, Number(raw), page)]);
  if (!book || !section) notFound();
  const addresses = section.chapters.flatMap((chapter) => chapter.pieces.map((piece) => piece.address));
  const [debates, translations] = await Promise.all([debatesForAddresses(addresses), getHadithTranslations(addresses)]);
  const tafsir = book.category === "tafsir";
  // In a tafsir: "2:63–64" for a comment on two ayahs, words for the surah's opening and the introduction.
  const label = (piece: (typeof section.chapters)[number]["pieces"][number]) => {
    if (!tafsir) return `${book.shortTitle} ${piece.label}`;
    const [sura, ayah] = piece.path;
    if (sura === 0) return `${t.book.introduction} ${ayah}`;
    if (ayah === 0) return t.book.opening;
    const last = piece.ayahs[piece.ayahs.length - 1];
    return `${book.shortTitle} ${piece.label}${last && last !== ayah ? `–${last}` : ""}`;
  };

  // Pages of a long section, then the sections before and after it.
  const back =
    section.page > 1
      ? { href: sectionHref(work, section.number, section.page - 1), label: messages.hadith.previousPage }
      : section.previous !== null
        ? { href: sectionHref(work, section.previous), label: t.book.previous }
        : null;
  const forward =
    section.page < section.pages
      ? { href: sectionHref(work, section.number, section.page + 1), label: messages.hadith.nextPage }
      : section.next !== null
        ? { href: sectionHref(work, section.next), label: t.book.next }
        : null;
  const nav = (
    <nav className="flex items-center justify-between gap-4 py-4 text-sm">
      {back ? (
        <Link href={back.href} className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {back.label}
        </Link>
      ) : (
        <span />
      )}
      {section.pages > 1 && (
        <span className="text-muted-foreground tabular-nums">
          {messages.hadith.page} {section.page} {messages.hadith.of} {section.pages}
        </span>
      )}
      {forward ? (
        <Link href={forward.href} className="inline-flex items-center gap-1">
          {forward.label}
          <ArrowRight className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  return (
    <>
      <nav className="mt-6 text-sm">
        <Link href={`/library/${work}`} className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {book.title} · {t.book.allSections}
        </Link>
      </nav>
      <BookSearchForm work={work} tafsir={tafsir} />
      <header className="flex flex-col gap-1 border-b pt-3 pb-4">
        <p className="text-sm text-muted-foreground">
          {tafsir
            ? section.number === 0
              ? t.book.introduction
              : `${t.book.surah} ${section.number}`
            : `${t.book.section} ${section.number}`}
        </p>
        <h1 className="ar text-3xl leading-loose" lang="ar" translate="no" dir="rtl">
          {section.title || (tafsir && section.number > 0 ? book.sections.find((s) => s.number === section.number)?.title : "")}
        </h1>
      </header>
      <PlaceRail
        items={section.chapters.flatMap((chapter) =>
          chapter.pieces.map((piece) => ({
            id: piece.anchor,
            label: piece.label,
            mark: (debates[piece.address] ?? []).length > 0,
          })),
        )}
      />
      {section.pages > 1 && nav}

      {section.chapters.map((chapter) => (
        <section key={chapter.index} className="border-b py-4">
          {chapter.title && (
            <h2
              className={`ar font-semibold leading-loose text-primary ${tafsir && section.number > 0 ? "quran text-2xl" : "text-xl"}`}
              lang="ar" translate="no"
              dir="rtl"
            >
              {chapter.title}
            </h2>
          )}
          <ol>
            {chapter.pieces.map((piece) => (
              <li
                key={piece.anchor}
                id={piece.anchor}
                className="long-row flex scroll-mt-4 flex-col gap-1 border-t py-3 first:border-t-0 target:bg-highlight sm:flex-row sm:items-baseline sm:gap-4"
              >
                <span className="flex min-w-24 shrink-0 flex-col gap-0.5">
                  <a href={`#${piece.anchor}`} className="text-sm font-medium tabular-nums no-underline">
                    {label(piece)}
                  </a>
                  {piece.ayahs.length > 0 && (
                    <Link href={`/quran/${piece.path[0]}#${piece.path[0]}-${piece.ayahs[0]}`} className="text-xs">
                      {t.book.quran} {piece.path[0]}:{piece.ayahs[0]}
                      {piece.ayahs.length > 1 && `–${piece.ayahs[piece.ayahs.length - 1]}`}
                    </Link>
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <ArabicText text={piece.text} />
                  {translations.has(piece.address) && <HadithTranslation translation={translations.get(piece.address)!} />}
                  <DebateMentions debates={debates[piece.address] ?? []} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <ScrollToHash />
      {nav}
      <HadithAttribution collection={book} />
    </>
  );
}
