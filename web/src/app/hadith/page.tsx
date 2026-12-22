import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { BookOnShelf, BookShelf } from "@/shared/ui/book-cover";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { COLLECTIONS } from "@/shared/addresses/hadith-query";
import { listCollections } from "@/modules/hadith/server";
import { HadithSearchForm } from "@/modules/hadith";

const messages = getMessages();
const t = messages.hadith;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function HadithPage() {
  return (
    <Page>
      <SectionHead section="hadith" title={t.title} lead={t.intro}>
        <HadithSearchForm />
        <p className="text-sm text-muted-foreground">{t.search.hint}</p>
      </SectionHead>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{t.loading}</p>}>
        <Collections />
      </Suspense>
    </Page>
  );
}

async function Collections() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const all = await listCollections();
  const quran = all.filter((c) => COLLECTIONS[c.id]?.group === "quran");
  return (
    <>
      <CollectionList collections={all.filter((c) => !quran.includes(c))} />
      {quran.length > 0 && (
        <section>
          <h2 className="mt-10 font-display text-xl font-semibold">{messages.library.quranBooks}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{messages.library.quranBooksHint}</p>
          <CollectionList collections={quran} />
        </section>
      )}
    </>
  );
}

function CollectionList({ collections }: { collections: Awaited<ReturnType<typeof listCollections>> }) {
  return (
    <BookShelf className="mt-6">
      {collections.map((c, i) => (
        <BookOnShelf
          key={c.id}
          href={`/hadith/${c.id}`}
          title={c.title}
          titleAr={c.titleAr}
          note={messages.library[c.canon === "shia" ? "shia" : "sunni"]}
          place={i}
        />
      ))}
    </BookShelf>
  );
}
