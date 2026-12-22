import { ArrowLeft, ArrowRight, Check, CircleCheck, HeartHandshake, Scale } from "lucide-react";
import Link from "next/link";
import { Note, QuestionChips, SourceCards } from "@/modules/assistant";
import { getMessages } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Motif } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";
import { pathHref } from "../paths.progress";
import type { Path, PathStep } from "../paths.types";

const messages = getMessages();
const t = messages.paths;

// One step: where the reader is on the path, the heading and the texts.
export function PathWalk({ path, step, number }: { path: Path; step: PathStep; number: number }) {
  const last = number === path.steps;
  return (
    <article data-path={path.slug} data-step={number}>
      <Stops path={path} current={number} />
      <div className="mt-5 text-sm text-muted-foreground">
        {path.title} · {t.number.replace("{n}", String(number)).replace("{total}", String(path.steps))}
        {path.status !== "published" && (
          <Badge variant="secondary" className="ms-2">
            {t.review}
          </Badge>
        )}
      </div>
      <h1 className="mt-1 max-w-3xl font-display text-3xl leading-tight font-semibold text-balance sm:text-4xl">{step.heading}</h1>
      {path.hard && number === 1 && <Note icon={<Scale className="size-5 shrink-0 text-primary" />}>{t.hard}</Note>}
      <SourceCards id={`path-${path.slug}-${number}`} selection={step.sources} />
      <nav className="mt-8 flex items-center gap-3">
        {number > 1 && (
          <Button asChild variant="outline" className="h-12 rounded-xl px-5 text-base">
            <Link href={pathHref(path.slug, number - 1)}>
              <ArrowLeft />
              {t.back}
            </Link>
          </Button>
        )}
        <Button asChild className="h-12 flex-1 rounded-xl px-6 text-base sm:flex-none">
          <Link href={pathHref(path.slug, last ? "done" : number + 1)}>
            {last ? t.finish : t.next}
            {last ? <Check /> : <ArrowRight />}
          </Link>
        </Button>
      </nav>
    </article>
  );
}

// The stops of the path; each opens its step.
function Stops({ path, current }: { path: Path; current: number }) {
  return (
    <nav aria-label={t.contents}>
      <ol className="flex gap-1.5">
        {path.headings.map((heading, i) => (
          <li key={i} className="flex-1">
            <Link
              href={pathHref(path.slug, i + 1)}
              title={heading}
              aria-label={`${i + 1}. ${heading}`}
              aria-current={i + 1 === current ? "step" : undefined}
              className="group/star block py-2.5"
            >
              <span className={cn("block h-2 rounded-full transition-colors", i < current ? "bg-(--tint-overview)" : "bg-(--tint-overview)/20 group-hover/star:bg-(--tint-overview)/40")} />
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

// The end: what was passed, and where to go on.
export function PathEnd({ path }: { path: Path }) {
  return (
    <article data-path={path.slug} data-step="done">
      <section data-tint="overview" className="relative isolate overflow-hidden rounded-3xl bg-(--tint)/12 px-5 py-8 sm:px-10 sm:py-12">
        <Motif name="stairs" className="section-motif absolute end-0 top-0 -z-10 h-full w-3/4 text-(--tint) sm:w-1/2" />
        <p className="flex items-center gap-2 text-sm font-medium text-(--tint)">
          <CircleCheck className="size-5" aria-hidden />
          {t.finished}
        </p>
        <h1 className="mt-2 max-w-2xl font-display text-3xl leading-tight font-semibold text-balance sm:text-4xl">{path.title}</h1>
        <p className="mt-3 max-w-xl">{t.finishedHint}</p>
        <ol className="mt-6 max-w-xl space-y-1">
          {path.headings.map((heading, i) => (
            <li key={i}>
              <Link href={pathHref(path.slug, i + 1)} className="flex min-h-9 items-center gap-3 text-foreground no-underline hover:text-(--tint)">
                <Check className="size-4 shrink-0 text-(--tint)" aria-hidden />
                {heading}
              </Link>
            </li>
          ))}
        </ol>
      </section>
      {path.supports && <Note icon={<HeartHandshake className="size-5 shrink-0 text-primary" />}>{messages.assistantAnswers.support}</Note>}
      <QuestionChips title={t.ask} questions={path.questions} className="mt-6" />
      <Button asChild className="mt-8 h-12 rounded-xl px-6 text-base">
        <Link href="/paths">
          {t.other}
          <ArrowRight />
        </Link>
      </Button>
    </article>
  );
}
