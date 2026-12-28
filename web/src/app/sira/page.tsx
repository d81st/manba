import { CalendarRange, ChevronDown, Map as MapIcon, Network } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Motif, StarNumber } from "@/shared/ui/motif";
import { TopicCards } from "@/modules/topics";
import { Page } from "@/shared/layout/page";
import { getMessages, plural } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { listPublishedTopics } from "@/modules/topics/server";
import { SIRA_PERIODS, SIRA_WORK } from "@/modules/sira";
import { getBookWork } from "@/modules/library/server";
import { BookSearchForm } from "@/modules/library";

const messages = getMessages();
const t = messages.sira;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// The section «Жизнеописание пророка» (docs/PLAN.md): the cards of people and
// events, then the life of the prophet in the order of the Sira of Ibn Hisham,
// its sections grouped in periods (lib/sira.ts).
const VIEWS = [
  { href: "/sira/timeline", icon: CalendarRange, motif: "years", title: t.views.timeline, hint: t.views.timelineHint },
  { href: "/sira/map", icon: MapIcon, motif: "road", title: t.views.map, hint: t.views.mapHint },
  { href: "/sira/people", icon: Network, motif: "graph", title: t.views.people, hint: t.views.peopleHint },
] as const;

const BOOKS = ["ibn_hisham", "maghazi_waqidi", "tarikh_khalifa", "tarikh_tabari"] as const;

export default function SiraPage() {
  return (
    <Page>
      <SectionHead section="sira" title={t.title} lead={t.intro} />
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {VIEWS.map(({ href, icon: Icon, motif, title, hint }) => (
          <li key={href}>
            <Link
              href={href}
              className="group/star flex h-full flex-col overflow-hidden rounded-2xl bg-(--tint)/10 text-foreground no-underline"
            >
              <Motif name={motif} className="h-28 w-full text-(--tint) transition-transform duration-500 group-hover/star:scale-105" />
              <span className="p-4">
                <span className="flex items-center gap-2 font-display text-lg font-semibold">
                  <Icon className="size-5 shrink-0 text-(--tint)" />
                  {title}
                </span>
                <span className="text-sm text-muted-foreground">{hint}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <BookSearchForm work={SIRA_WORK} />
      <p className="text-sm text-muted-foreground">{t.searchHint}</p>
      <Suspense
        fallback={
          <p className="mt-6 text-muted-foreground">
            {messages.hadith.loading}
          </p>
        }
      >
        <Cards />
        <Periods />
      </Suspense>
    </Page>
  );
}

async function Cards() {
  await connection();
  if (!isDatabaseConfigured())
    return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const cards = (await listPublishedTopics())
    .filter((topic) => topic.category === "sira")
    .sort((a, b) => a.id - b.id);
  return (
    <section>
      <h2 className="mt-10 mb-1 font-display text-xl font-semibold">
        {t.cards}
      </h2>
      {cards.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t.noCards} <Link href="/admin/topics?category=sira">{t.drafts}</Link>
        </p>
      ) : (
        <TopicCards topics={cards} look="ledger" />
      )}
    </section>
  );
}

async function Periods() {
  await connection();
  if (!isDatabaseConfigured()) return null;
  const book = await getBookWork(SIRA_WORK);
  if (!book) return <p className="mt-6 text-muted-foreground">{t.noBook}</p>;
  return (
    <section>
      <h2 className="mt-10 mb-1 font-display text-xl font-semibold">
        {t.timeline}
      </h2>
      <p className="mb-3 max-w-3xl text-sm text-muted-foreground">
        {t.timelineHint}
      </p>
      <ol className="relative before:absolute before:start-[1.375rem] before:top-6 before:bottom-10 before:border-s-2 before:border-dashed before:border-(--tint)/50">
        {SIRA_PERIODS.map((period, index) => {
          const sections = book.sections.filter(
            (s) => s.number >= period.from && s.number <= period.to,
          );
          return (
            <li key={period.from}>
              <details
                className="group relative"
                open={index === 1}
              >
                <summary className="group/star flex cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                  <StarNumber className="rounded-full bg-background">{index + 1}</StarNumber>
                  <span className="flex flex-1 flex-col">
                    <span className="font-display text-lg leading-snug font-semibold group-hover/star:text-(--tint)">{period.title}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {plural(sections.length, t.sections)} ·{" "}
                      {sections[0]?.first}–{sections.at(-1)?.last}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <ol className="ms-[3.75rem] mb-4 rounded-xl border bg-card">
                  {sections.map((section) => (
                    <li
                      key={section.number}
                      className="border-b last:border-b-0"
                    >
                      <Link
                        href={`/library/${SIRA_WORK}/s/${section.number}`}
                        className="flex items-baseline gap-3 px-4 py-2.5 no-underline hover:bg-accent"
                      >
                        <span className="min-w-8 text-xs tabular-nums text-muted-foreground">
                          {section.number}
                        </span>
                        <span
                          className="ar flex-1 text-lg text-foreground"
                          lang="ar" translate="no"
                          dir="rtl"
                        >
                          {section.title}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {section.first}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 text-xs text-muted-foreground">{t.source}</p>
      <h2 className="mt-10 mb-1 font-display text-xl font-semibold">{t.books}</h2>
      <p className="mb-2 text-sm text-muted-foreground">{t.booksHint}</p>
      <ul className="mb-8 list-disc space-y-1 ps-5 text-sm">
        {BOOKS.map((work) => (
          <li key={work}>
            <Link href={`/library/${work}`}>{t.bookTitles[work]}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
