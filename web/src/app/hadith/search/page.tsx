import { CircleAlert, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { getMessages, plural } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { acquireHeavyForSession } from "@/shared/load-session";
import { COLLECTIONS, hadithAnchor, hadithPath, parseHadithQuery, refLabel, schemeOf } from "@/shared/addresses/hadith-query";
import { highlight, likePatterns } from "@/shared/addresses/quran-query";
import { HADITH_SEARCH_LIMIT, HadithSearchForm, HadithTranslation } from "@/modules/hadith";
import { searchHadith, searchHadithTranslations } from "@/modules/hadith/server";

const messages = getMessages();
const t = messages.hadith;

export function generateMetadata(): Metadata {
  return { title: t.search.title };
}

export default function HadithSearchPage({ searchParams }: PageProps<"/hadith/search">) {
  return (
    <Page>
      <SectionHead
        section="hadith"
        title={t.search.title}
        nav={
          <nav className="mt-5 text-sm">
            <Link href="/hadith">← {t.title}</Link>
          </nav>
        }
      />
      <Suspense fallback={<HadithSearchForm />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Search({ searchParams }: { searchParams: PageProps<"/hadith/search">["searchParams"] }) {
  await connection();
  const { q: raw, work } = await searchParams;
  const query = typeof raw === "string" ? raw : "";
  const collection = typeof work === "string" && work in COLLECTIONS ? work : undefined;
  const parsed = parseHadithQuery(query, collection);
  if (parsed.kind === "ref") redirect(hadithPath(parsed.work, parsed.path));

  return (
    <>
      <HadithSearchForm query={query} work={collection} />
      <p className="mb-2 text-sm text-muted-foreground">{t.search.hint}</p>
      {parsed.kind === "unsupported" && <Notice kind="info">{t.search.unsupported}</Notice>}
      {parsed.kind === "text" && <Results words={parsed.words} diacritics={parsed.diacritics} />}
      {parsed.kind === "translation" && <Results words={parsed.words} language={parsed.language} diacritics={false} />}
    </>
  );
}

// "language": the words are of a translation; without it they are Arabic.
async function Results({ words, language, diacritics }: { words: string[]; language?: "ru" | "en"; diacritics: boolean }) {
  if (!isDatabaseConfigured()) return <Notice kind="warning">{messages.quran.noDatabase}</Notice>;
  const release = await acquireHeavyForSession();
  if (!release) return <Notice kind="info">{messages.load.busy}</Notice>;
  const result = await (
    language ? searchHadithTranslations(likePatterns(words), language) : searchHadith(likePatterns(words), diacritics)
  ).finally(release);
  if (result.total === 0) return <Notice kind="info">{t.search.nothing}</Notice>;

  return (
    <section>
      <p className="mt-4">
        {t.search.found}: {plural(result.total, t.hadiths)}
        {diacritics && ` (${t.search.withDiacritics})`}
        {result.total > HADITH_SEARCH_LIMIT && (
          <span className="text-muted-foreground">
            {" "}
            {t.search.limited.replace("{limit}", String(HADITH_SEARCH_LIMIT))}
          </span>
        )}
      </p>
      <ol className="mt-2 mb-6">
        {result.hits.map((hit) => (
          <li
            key={`${hit.work}-${hadithAnchor(hit.path)}`}
            className="long-row flex flex-col gap-1 border-b py-4 sm:flex-row sm:items-baseline sm:gap-4"
          >
            <Link
              href={hadithPath(hit.work, hit.path)}
              className="min-w-24 shrink-0 text-sm tabular-nums no-underline"
            >
              {hit.workTitle} {refLabel(schemeOf(hit.work), hit.path, hit.variants)}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="ar text-[1.3rem] leading-[2.1]" lang="ar" translate="no" dir="rtl">
              {highlight(hit.text, language ? [] : words, diacritics).map((piece, i) =>
                piece.match ? (
                  <mark key={i} className="rounded bg-highlight text-inherit">
                    {piece.text}
                  </mark>
                ) : (
                  piece.text
                ),
              )}
            </p>
            {hit.translation && <HadithTranslation translation={hit.translation} words={language ? words : []} found={language} />}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Notice({ kind, children }: { kind: "info" | "warning"; children: React.ReactNode }) {
  const Icon = kind === "info" ? Info : CircleAlert;
  return (
    <Alert variant={kind === "warning" ? "destructive" : "default"} className="mt-4">
      <Icon className="size-4" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
