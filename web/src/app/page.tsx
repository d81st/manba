import {
  BadgeHelp,
  BookA,
  Bookmark,
  BookOpen,
  FlaskConical,
  Footprints,
  History,
  Landmark,
  Library,
  ListChecks,
  type LucideIcon,
  Map,
  MessageCircleQuestion,
  Network,
  Orbit,
  Scale,
  Quote,
  ScrollText,
  MessagesSquare,
  SearchX,
  SquareLibrary,
  Waypoints,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AskHero, Examples, QuestionChips } from "@/modules/assistant";
import { offeredQuestions } from "@/modules/assistant/server";
import { ContinueReading } from "@/modules/bookmarks";
import { ClaimQuestion } from "@/modules/claims";
import { claimOfTheDay } from "@/modules/claims/server";
import { WholeDownload } from "@/modules/exports";
import { WholePdfLink } from "@/modules/exports/server";
import { Page } from "@/shared/layout/page";
import { LOOKS, type SectionName } from "@/shared/layout/section-look";
import { SiteShell } from "@/shared/layout/site-shell";
import { Badge } from "@/shared/ui/badge";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages, type Messages } from "@/shared/i18n";
import { Motif } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";

const t = getMessages();

type SectionKey = keyof Messages["home"]["sections"];

const ICONS: Record<SectionKey, LucideIcon> = {
  knowledgeMap: Waypoints,
  galaxy: Orbit,
  library: BookOpen,
  encyclopedia: Library,
  quranMap: Map,
  glossary: BookA,
  sira: ScrollText,
  cities: Landmark,
  hardTopics: Scale,
  quranText: SquareLibrary,
  origins: Network,
  science: FlaskConical,
  timeline: History,
  tests: ListChecks,
  claims: BadgeHelp,
  paths: Footprints,
  phrases: Quote,
  assistant: MessageCircleQuestion,
  notFound: SearchX,
  bookmarks: Bookmark,
  debates: MessagesSquare,
};

// Sections that already have pages.
const LINKS: Partial<Record<SectionKey, string>> = {
  knowledgeMap: "/knowledge",
  galaxy: "/galaxy",
  library: "/library",
  quranMap: "/quran/map",
  glossary: "/glossary",
  encyclopedia: "/topics",
  hardTopics: "/topics?category=hard",
  quranText: "/quran-text",
  sira: "/sira",
  cities: "/cities",
  origins: "/origins",
  science: "/science",
  timeline: "/history",
  tests: "/tests",
  claims: "/claims",
  paths: "/paths",
  phrases: "/phrases",
  assistant: "/assistant",
  notFound: "/not-found-in-sources",
  bookmarks: "/bookmarks",
  debates: "/debates",
};

// Sections whose look (shared/layout/section-look.ts) has another name.
const LOOK_OF: Partial<Record<SectionKey, SectionName>> = {
  knowledgeMap: "knowledge",
  galaxy: "galaxy",
  library: "library",
  quranMap: "quranMap",
  glossary: "glossary",
  sira: "sira",
  cities: "cities",
  quranText: "quranText",
  origins: "origins",
  science: "science",
  timeline: "history",
  tests: "tests",
  claims: "claims",
  paths: "paths",
  phrases: "phrases",
  assistant: "assistant",
  notFound: "notFound",
  bookmarks: "bookmarks",
  debates: "debates",
};

// The sections to look at and to play with: shown first, with their pictures.
const EXPLORE: SectionKey[] = ["paths", "claims", "phrases", "quranMap"];

export default function Home() {
  const names = t.home.sections;
  // The assistant is the question box above.
  const rest = (Object.keys(names) as SectionKey[]).filter((key) => key !== "assistant" && !EXPLORE.includes(key));

  return (
    <SiteShell>
      <Page>
        <AskHero>
          <Suspense fallback={<div className="h-24" />}>
            <Offered />
          </Suspense>
        </AskHero>
        <Suspense fallback={null}>
          <ClaimToday />
        </Suspense>
        <ContinueReading />
        <h2 className="mt-10 mb-4 font-display text-2xl font-semibold">{t.home.exploreTitle}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXPLORE.map((key) => (
            <ExploreCard key={key} section={key} name={names[key]} />
          ))}
        </ul>
        <h2 className="mt-12 font-display text-2xl font-semibold">{t.home.sectionsTitle}</h2>
        <p className="mt-1 mb-4 max-w-3xl text-muted-foreground">{t.home.start}</p>
        <ul className="grid grid-cols-1 gap-x-8 border-t sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((key) => (
            <SectionCard key={key} section={key} name={names[key]} />
          ))}
        </ul>
        <section id="download" className="mt-12 scroll-mt-20">
          <h2 className="font-display text-2xl font-semibold">{t.home.downloadTitle}</h2>
          <WholeDownload
            pdf={
              <Suspense fallback={null}>
                <WholePdfLink />
              </Suspense>
            }
          />
        </section>
      </Page>
    </SiteShell>
  );
}

// Published questions, another part of them each day; before any is
// published, the examples of the search.
async function Offered() {
  await connection();
  const questions = isDatabaseConfigured() ? await offeredQuestions(activeLocale(), 6) : [];
  if (questions.length === 0) return <Examples />;
  return <QuestionChips title={t.assistantAnswers.offered} questions={questions} />;
}

// One claim a day to guess at; nothing until there are published ones.
async function ClaimToday() {
  await connection();
  const claim = isDatabaseConfigured() ? await claimOfTheDay(activeLocale()) : null;
  return claim && <ClaimQuestion claim={claim} label={t.claims.today} className="mt-6" />;
}

// A picture of the section above its name.
function ExploreCard({ section, name }: { section: SectionKey; name: string }) {
  const look = LOOKS[LOOK_OF[section] ?? "topics"];
  return (
    <li data-tint={look.tint}>
      <Link href={LINKS[section] ?? "/"} className="group/star flex h-full overflow-hidden rounded-2xl bg-(--tint)/10 text-foreground no-underline sm:flex-col">
        <Motif name={look.motif} className="w-32 shrink-0 text-(--tint) transition-transform duration-500 group-hover/star:scale-105 sm:h-32 sm:w-full" />
        <span className="flex flex-col gap-1 p-4">
          <span className="font-display text-lg leading-snug font-semibold group-hover/star:text-(--tint)">{name}</span>
          <span className="text-sm text-muted-foreground">{t.home.hints[section]}</span>
        </span>
      </Link>
    </li>
  );
}

function SectionCard({ section, name }: { section: SectionKey; name: string }) {
  const Icon = ICONS[section];
  const href = LINKS[section];
  const body = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-(--tint)/12 text-(--tint) transition-colors group-hover/star:bg-(--tint) group-hover/star:text-(--tint-ink)">
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium group-hover/star:text-(--tint)">{name}</span>
        <span className="text-sm text-muted-foreground">{t.home.hints[section]}</span>
      </span>
      {/* The row itself is the link; only a section to come says so. */}
      {!href && <Badge variant="secondary">{t.home.soon}</Badge>}
    </>
  );
  const row = "group/star flex h-full items-center gap-4 border-b py-4";
  return (
    <li data-tint={LOOKS[LOOK_OF[section] ?? "topics"].tint}>
      {href ? (
        <Link href={href} className={cn(row, "text-foreground no-underline")}>
          {body}
        </Link>
      ) : (
        <div className={cn(row, "text-muted-foreground")}>{body}</div>
      )}
    </li>
  );
}
