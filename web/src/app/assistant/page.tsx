import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { activeLocale, getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { acquireHeavyForSession } from "@/shared/load-session";
import { getSession } from "@/shared/auth/auth";
import { ask, offeredQuestions, recordMiss, reply } from "@/modules/assistant/server";
import { Answer, AskForm, Examples, FollowUpForm, MAX_QUESTION, Prepared, QuestionChips, SiteReply } from "@/modules/assistant";
import { Lead } from "@/shared/ui/lead";
import Link from "next/link";

const messages = getMessages();
const t = messages.assistant;
const a = messages.assistantAnswers;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// «Ассистент по источникам» (docs/PLAN.md, migrations 024 and 118): first the
// prepared answers, then a search by the words of the question.
export default function AssistantPage({ searchParams }: PageProps<"/assistant">) {
  return (
    <Page>
      <SectionHead section="assistant" title={t.title} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{messages.hadith.loading}</p>}>
        <Assistant searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 text-xs text-muted-foreground">{t.note}</p>
    </Page>
  );
}

async function Assistant({ searchParams }: Pick<PageProps<"/assistant">, "searchParams">) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, MAX_QUESTION) : "";
  const after = typeof params.after === "string" ? params.after.slice(0, 80) : undefined;
  const view = params.view === "graph" ? "graph" : "list";
  const href = (patch: Record<string, string>) => `/assistant?${new URLSearchParams({ q, view, all: "1", ...patch }).toString()}`;

  if (!q.trim()) {
    const offered = isDatabaseConfigured() ? await offeredQuestions(activeLocale(), 12) : [];
    return (
      <>
        <Lead className="mt-1">{t.intro}</Lead>
        <AskForm q={q} view={view} />
        {offered.length > 0 ? <QuestionChips title={a.offered} questions={offered} className="mt-6" /> : <Examples />}
      </>
    );
  }
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;

  // Only the search was asked for ("all"), or its graph: no prepared answer.
  const searchOnly = params.all === "1" || view === "graph";
  const known = searchOnly
    ? { answers: [], site: [], maybe: [] }
    : await reply(q, after, activeLocale(), (await getSession())?.role === "admin");

  if (known.answers.length + known.site.length > 0) {
    const last = known.answers.at(-1);
    const offered = new Set(known.answers.flatMap((x) => x.related.map((r) => r.slug)));
    return (
      <>
        <AskForm q={q} view={view} />
        {known.site.map((index) => (
          <SiteReply key={index} index={index} />
        ))}
        {known.answers.map((answer) => (
          <Prepared key={answer.slug} answer={answer} />
        ))}
        <QuestionChips title={a.alsoMaybe} questions={known.maybe.filter((m) => !offered.has(m.slug))} className="mt-5" />
        {last && <FollowUpForm after={last.slug} className="mt-6" />}
        {last && (
          <p className="mt-4 text-sm">
            <Link href={href({})}>{a.search}</Link>
          </p>
        )}
      </>
    );
  }

  const release = await acquireHeavyForSession();
  if (!release) {
    return (
      <>
        <AskForm q={q} view={view} />
        <QuestionChips title={a.maybe} questions={known.maybe} className="mt-5" />
        <p className="mt-6 text-muted-foreground">{messages.load.busy}</p>
      </>
    );
  }
  const result = await ask(q, activeLocale()).finally(release);
  const found = result.quran.length + result.hadith.length + result.pages.length;
  // A question about a place ("2:255") is answered by the search itself.
  const missed = !searchOnly && result.analysis.words.length > 0 && (result.analysis.refs.length === 0 || found === 0);
  if (missed) await recordMiss(result.analysis);

  return (
    <>
      <AskForm q={q} view={view} />
      <QuestionChips title={a.maybe} questions={known.maybe} className="mt-5" />
      {missed && found > 0 && <p className="mt-6 text-sm text-muted-foreground">{a.noAnswer}</p>}
      <Answer result={result} view={view} href={href} />
    </>
  );
}
