import {
  BookA,
  Bookmark,
  BookOpen,
  FlaskConical,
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
import { WholeDownload } from "@/modules/exports";
import { WholePdfLink } from "@/modules/exports/server";
import { Page } from "@/shared/layout/page";
import { SiteShell } from "@/shared/layout/site-shell";
import { Badge } from "@/shared/ui/badge";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages, type Messages } from "@/shared/i18n";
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
  assistant: "/assistant",
  notFound: "/not-found-in-sources",
  bookmarks: "/bookmarks",
  debates: "/debates",
};

// The sections to look at and to play with: shown first, as larger cards.
const EXPLORE: SectionKey[] = ["quranMap", "tests", "origins", "galaxy"];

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
        <ContinueReading />
        <h2 className="mt-8 mb-4 text-xl font-semibold">{t.home.exploreTitle}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXPLORE.map((key) => (
            <SectionCard key={key} section={key} name={names[key]} large />
          ))}
        </ul>
        <h2 className="mt-8 text-xl font-semibold">{t.home.sectionsTitle}</h2>
        <p className="mt-1 mb-4 max-w-3xl text-muted-foreground">{t.home.start}</p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((key) => (
            <SectionCard key={key} section={key} name={names[key]} />
          ))}
        </ul>
        <section id="download" className="mt-8 scroll-mt-20">
          <h2 className="text-xl font-semibold">{t.home.downloadTitle}</h2>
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

function SectionCard({ section, name, large = false }: { section: SectionKey; name: string; large?: boolean }) {
  const Icon = ICONS[section];
  const href = LINKS[section];
  const body = (
    <>
      <Icon className={cn("shrink-0", large ? "size-8" : "size-5", href ? "text-primary" : "text-muted-foreground")} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn(large && "text-lg font-medium")}>{name}</span>
        <span className="text-sm text-muted-foreground">{t.home.hints[section]}</span>
      </span>
      {/* The card itself is the link; only a section to come says so. */}
      {!href && <Badge variant="secondary">{t.home.soon}</Badge>}
    </>
  );
  const box = cn(
    "flex h-full gap-3 rounded-xl border bg-card text-card-foreground shadow-sm",
    large ? "items-center p-5 sm:flex-col sm:items-start" : "items-center p-4",
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={cn(box, "no-underline transition-colors hover:border-primary hover:bg-accent")}>
          {body}
        </Link>
      ) : (
        <div className={cn(box, "text-muted-foreground")}>{body}</div>
      )}
    </li>
  );
}
