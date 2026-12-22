import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { BookOnShelf, BookShelf } from "@/shared/ui/book-cover";
import { TopicCards } from "@/modules/topics";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { listPublishedTopics } from "@/modules/topics/server";

const messages = getMessages();
const t = messages.quranText;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// The section «История текста Корана» (docs/PLAN.md): its topics in the order
// they were set up, and the books of the library it draws on.
const BOOKS = [
  { href: "/hadith/masahif_ibn_abi_dawud", work: "masahif_ibn_abi_dawud", titleAr: "كتاب المصاحف" },
  { href: "/hadith/fadail_abu_ubayd", work: "fadail_abu_ubayd", titleAr: "فضائل القرآن" },
  { href: "/library/sabaa_ibn_mujahid", work: "sabaa_ibn_mujahid", titleAr: "كتاب السبعة" },
  { href: "/library/ansab_baladhuri", work: "ansab_baladhuri", titleAr: "أنساب الأشراف" },
] as const;

export default function QuranTextPage() {
  return (
    <Page>
      <SectionHead section="quranText" title={t.title} lead={t.intro} />
      <h2 className="mt-8 mb-1 font-display text-xl font-semibold">
        {t.topics}
      </h2>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Topics />
      </Suspense>
      <h2 className="mt-8 mb-1 font-display text-xl font-semibold">
        {t.sources}
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">{t.sourcesHint}</p>
      <BookShelf className="mb-8 lg:grid-cols-4">
        {BOOKS.map((book, i) => (
          <BookOnShelf key={book.work} href={book.href} title={messages.quranText.books[book.work]} titleAr={book.titleAr} place={i} />
        ))}
      </BookShelf>
    </Page>
  );
}

async function Topics() {
  await connection();
  if (!isDatabaseConfigured())
    return <p className="text-destructive">{messages.quran.noDatabase}</p>;
  const topics = (await listPublishedTopics())
    .filter((topic) => topic.category === "quran_text")
    .sort((a, b) => a.id - b.id);
  if (topics.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t.empty}{" "}
        <Link href="/admin/topics?category=quran_text">{t.drafts}</Link>
      </p>
    );
  }
  return (
    <TopicCards topics={topics} look="steps" />
  );
}
