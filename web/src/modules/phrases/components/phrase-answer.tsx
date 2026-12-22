import { ArrowRight, CircleCheck, Scale } from "lucide-react";
import Link from "next/link";
import { Note, SourceCards } from "@/modules/assistant";
import { TranslationMark } from "@/modules/translations";
import { getMessages } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/ui/utils";
import type { BiblePassage, Origin, Phrase, Places } from "../phrases.types";
import { ORIGIN_ICONS, phrasePath } from "./phrase-question";

const t = getMessages().phrases;
const { synodal } = getMessages().translations;

// Where the phrase is from, the whole passage with what stands around it, and
// words like these elsewhere. "guess": what the reader chose, if anything.
export function PhraseAnswer({ phrase, guess }: { phrase: Phrase; guess: Origin | null }) {
  const Icon = ORIGIN_ICONS[phrase.origin];
  const alike = guess !== null && guess !== phrase.origin && phrase.nearOrigins.includes(guess);
  return (
    <article data-phrase={phrase.slug} data-origin={phrase.origin}>
      <h1 className="max-w-3xl font-display text-2xl leading-snug font-semibold text-balance sm:text-3xl" lang="ru">
        «…{phrase.phrase}…»
      </h1>
      <div data-tint="work" className="mt-5 rounded-3xl rounded-ss-none bg-(--tint)/12 p-5 sm:p-7">
        {guess === phrase.origin ? (
          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-primary">
            <CircleCheck className="size-5" aria-hidden />
            {t.right}
          </p>
        ) : (
          guess && (
            <p className="mb-2 text-sm text-muted-foreground">
              {t.chosen}: {t.guesses[guess]}
              {alike && `. ${t.alike}`}
            </p>
          )
        )}
        <p className="flex items-center gap-3 font-display text-3xl leading-snug font-semibold text-(--tint)">
          <Icon className="size-7 shrink-0" aria-hidden />
          {t.origins[phrase.origin]}
        </p>
        {phrase.note && <p className="mt-3 max-w-3xl">{phrase.note}</p>}
        {phrase.status !== "published" && (
          <Badge variant="secondary" className="mt-3">
            {t.review}
          </Badge>
        )}
        {phrase.next && (
          <p className="mt-4 text-sm">
            <Link href={phrasePath(phrase.next.slug)} className="inline-flex min-h-9 items-center gap-1.5 font-medium text-(--tint)">
              {t.next}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        )}
      </div>
      {phrase.hard && <Note icon={<Scale className="size-5 shrink-0 text-primary" />}>{t.hard}</Note>}
      <PlaceCards id={`phrase-${phrase.slug}`} places={phrase.source} open />
      {phrase.nearOrigins.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">{t.near}</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t.nearHint}</p>
          <PlaceCards id={`near-${phrase.slug}`} places={phrase.near} />
        </section>
      )}
      {phrase.next && (
        <Button asChild className="mt-8 h-12 rounded-xl px-6 text-base">
          <Link href={phrasePath(phrase.next.slug)}>
            {t.next}
            <ArrowRight />
          </Link>
        </Button>
      )}
    </article>
  );
}

function PlaceCards({ id, places, open = false }: { id: string; places: Places; open?: boolean }) {
  return (
    <>
      {places.islam.leads.length > 0 && <SourceCards id={id} selection={places.islam} />}
      {places.bible.length > 0 && (
        <ol className="mt-4 space-y-3">
          {places.bible.map((passage) => (
            <Passage key={passage.address} passage={passage} open={open} />
          ))}
        </ol>
      )}
    </>
  );
}

// A verse of the Bible as the ayahs are shown: the original, the translation,
// then the verses around it.
function Passage({ passage, open }: { passage: BiblePassage; open: boolean }) {
  const verse = passage.verses.find((v) => v.inside);
  return (
    <li className="rounded-e-xl border-s-4 border-(--binding-3)/70 bg-background p-3 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <Link href={passage.href} className="font-medium">
          {passage.label}
        </Link>
        <Badge variant="outline">{t.bible}</Badge>
      </div>
      <p className={cn("leading-relaxed text-muted-foreground", passage.dir === "rtl" ? "text-xl" : "text-lg")} lang={passage.language} dir={passage.dir}>
        {passage.original}
      </p>
      <TranslationMark by={synodal} className="mt-3" />
      <p className="mt-1.5 leading-relaxed" lang="ru">
        {verse?.text}
      </p>
      {passage.verses.length > 1 && (
        <details className="mt-3 text-sm" open={open}>
          <summary className="min-h-8 cursor-pointer text-muted-foreground">{t.around}</summary>
          <ul className="mt-2 space-y-1.5 border-s-2 ps-3" lang="ru">
            {passage.verses.map((v) => (
              <li key={v.n} className={v.inside ? "font-medium" : "text-muted-foreground"}>
                <span className="me-1.5 text-xs tabular-nums">{v.n}</span>
                {v.text}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
