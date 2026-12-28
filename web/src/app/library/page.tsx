import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { BookOnShelf, BookShelf } from "@/shared/ui/book-cover";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { COLLECTIONS } from "@/shared/addresses/hadith-query";
import { listCollections } from "@/modules/hadith/server";
import { BOOK_CATEGORIES } from "@/modules/library";
import { listBookWorks } from "@/modules/library/server";

const messages = getMessages();
const t = messages.library;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

const shelfTitle = "mt-10 mb-4 font-display text-xl font-semibold";

export default function LibraryPage() {
  return (
    <Page>
      <SectionHead section="library" title={t.title} lead={t.intro} />
      <Link href="/quran" className="group/star flex items-center gap-5 rounded-2xl bg-primary p-5 text-primary-foreground no-underline sm:p-7">
        <BookOpen className="size-9 shrink-0" />
        <span className="flex-1">
          <span className="block font-display text-2xl font-semibold">{t.quran}</span>
          <span className="text-sm opacity-85">{t.quranHint}</span>
        </span>
        <span aria-hidden className="quran hidden text-5xl leading-none sm:block" lang="ar" translate="no">
          القرآن
        </span>
      </Link>
      <h2 className={shelfTitle}>{t.hadith}</h2>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Collections />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Books />
      </Suspense>
    </Page>
  );
}

async function Collections() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="text-destructive">{messages.quran.noDatabase}</p>;
  const all = await listCollections();
  // Early books of reports on the Quran are read like collections but listed apart.
  const list = (collections: typeof all) => (
    <BookShelf>
      {collections.map((c, i) => (
        <BookOnShelf
          key={c.id}
          href={`/hadith/${c.id}`}
          title={c.title}
          titleAr={c.titleAr}
          note={t[c.canon === "shia" ? "shia" : "sunni"]}
          place={i}
        />
      ))}
    </BookShelf>
  );
  const quran = all.filter((c) => COLLECTIONS[c.id]?.group === "quran");
  return (
    <>
      {list(all.filter((c) => !quran.includes(c)))}
      {quran.length > 0 && (
        <section>
          <h2 className={shelfTitle}>{t.quranBooks}</h2>
          <p className="mb-4 max-w-3xl text-sm text-muted-foreground">{t.quranBooksHint}</p>
          {list(quran)}
        </section>
      )}
    </>
  );
}

async function Books() {
  await connection();
  if (!isDatabaseConfigured()) return null;
  const books = await listBookWorks();
  return BOOK_CATEGORIES.map((category) => {
    const group = books.filter((b) => b.category === category);
    if (group.length === 0) return null;
    return (
      <section key={category}>
        <h2 className={shelfTitle}>{t[category]}</h2>
        <p className="mb-4 max-w-3xl text-sm text-muted-foreground">{t[`${category}Hint`]}</p>
        <BookShelf>
          {group.map((b, i) => (
            <BookOnShelf key={b.id} href={`/library/${b.id}`} title={b.title} titleAr={b.titleAr} place={i + BOOK_CATEGORIES.indexOf(category)} />
          ))}
        </BookShelf>
      </section>
    );
  });
}
