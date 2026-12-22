import { BookText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { TopicCards } from "@/modules/topics";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import type { TopicSummary } from "@/modules/topics";
import { listPublishedTopics, listTopicsForAdmin } from "@/modules/topics/server";
import { isPreview } from "@/shared/auth/preview";
import { PreviewBar } from "@/shared/layout/preview";

const messages = getMessages();
const t = messages.science;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// The books of the section in the library (migration 021).
const BOOKS = [
  "uyun_anba",
  "ikhbar_ulama",
  "sharh_isharat_tusi",
  "tahafut_ghazali",
  "munqidh_ghazali",
  "jawahir_quran_ghazali",
  "ighathat_lahfan",
  "muwafaqat_shatibi",
  "itqan_suyuti",
];

// «Ислам и наука» (docs/PLAN.md): the historical contribution (topics of the
// category science) and the claims that texts foretell discoveries
// (science_claims), never mixed (migration 021).
export default function SciencePage({ searchParams }: PageProps<"/science">) {
  return (
    <Page>
      <SectionHead section="science" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{messages.hadith.loading}</p>}>
        <Science searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Science({ searchParams }: Pick<PageProps<"/science">, "searchParams">) {
  await connection();
  const preview = await isPreview(await searchParams);
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const topics = (preview ? await listTopicsForAdmin() : await listPublishedTopics())
    .filter((topic) => topic.status !== "retired")
    .sort((a, b) => a.id - b.id);
  const history = topics.filter((topic) => topic.category === "science");
  const claims = topics.filter((topic) => topic.category === "science_claims");

  return (
    <>
      <PreviewBar href="/science" preview={preview} />
      <Part title={t.history} hint={t.historyHint} topics={history} preview={preview} />
      <Part title={t.claims} hint={t.claimsHint} topics={claims} preview={preview} />
      <h2 className="mt-10 mb-3 font-display text-xl font-semibold">{t.books}</h2>
      <ul className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {BOOKS.map((id) => (
          <li key={id}>
            <Link href={`/library/${id}`} className="flex min-h-10 items-center gap-2.5 text-foreground no-underline hover:text-(--tint)">
              <BookText className="size-4 shrink-0 text-(--tint)" aria-hidden />
              {bookTitle(id)}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

const bookTitle = (id: string) => {
  const titles = getMessages().science.bookTitles;
  return id in titles ? titles[id as keyof typeof titles] : id;
};

function Part({
  title,
  hint,
  topics,
  preview,
}: {
  title: string;
  hint: string;
  topics: TopicSummary[];
  preview: boolean;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{hint}</p>
      {topics.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t.empty} <Link href="/admin/topics">{t.drafts}</Link>
        </p>
      ) : (
        <TopicCards topics={topics} look="ledger" preview={preview} />
      )}
    </section>
  );
}
