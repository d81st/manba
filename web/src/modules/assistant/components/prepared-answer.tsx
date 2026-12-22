import { ArrowRight, HeartHandshake, Scale } from "lucide-react";
import Link from "next/link";
import { HadithTranslation } from "@/modules/hadith";
import { TranslationText } from "@/modules/quran";
import { TranslationMark } from "@/modules/translations";
import { getMessages, plural } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { Reveal } from "@/shared/ui/reveal";
import { cn } from "@/shared/ui/utils";
import { ANSWER_SECTIONS, type AnswerCard, type AnswerCounts, type AroundAyah, type PreparedAnswer, type SourceHit, type SourceSelection, type AnswerSection } from "../assistant.types";
import { QuestionChips } from "./question-chips";

const t = getMessages().assistantAnswers;

// An answer put together from the sources: a few texts at once, the rest
// behind a button, then the questions to go on with. The only words of the
// site are the labels and the notes.
export function Prepared({ answer }: { answer: PreparedAnswer }) {
  return (
    <section className="mt-5 rounded-3xl border bg-card p-4 text-card-foreground sm:p-7" data-answer={answer.slug}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {t.understood}
        {answer.status !== "published" && <Badge variant="secondary">{t.review}</Badge>}
      </div>
      <h2 className="mt-1 font-display text-2xl leading-snug font-semibold text-balance sm:text-3xl">{answer.question}</h2>
      <Counts counts={answer.counts} />
      {t.supportFor.includes(answer.slug) && (
        <Note icon={<HeartHandshake className="size-5 shrink-0 text-primary" />}>{t.support}</Note>
      )}
      {answer.hard && <Note icon={<Scale className="size-5 shrink-0 text-primary" />}>{t.hard}</Note>}
      {answer.focused && <p className="mt-3 text-sm text-muted-foreground">{t.focused}</p>}
      <SourceCards id={answer.slug} selection={answer} />
      {answer.topic && (
        <p className="mt-4 text-sm">
          {t.topic}{" "}
          <Link href={answer.topic.href} className="font-medium">
            {answer.topic.title}
          </Link>
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">{t.notFatwa}</p>
      <QuestionChips title={t.next} questions={answer.related} className="mt-4 border-t pt-4" />
    </section>
  );
}

// The sources of an answer: the first cards, and the rest behind a button.
// "sections": other names of the sections, where the assistant's do not fit.
export function SourceCards({ id, selection, sections = t.sections }: { id: string; selection: SourceSelection; sections?: Record<AnswerSection, string> }) {
  return (
    <>
      <ol className="mt-4 space-y-3">
        {selection.leads.map((card) => (
          <Card key={card.hits[0].address} card={card} around={card.around} section={card.section === "direct" ? undefined : sections[card.section]} />
        ))}
      </ol>
      {selection.more.length > 0 && (
        <Reveal id={`more-${id}`} remember="assistant-more" title={t.more} count={String(selection.more.length)} className="mt-3">
          {ANSWER_SECTIONS.map((section) => {
            const cards = selection.more.filter((c) => c.section === section);
            if (cards.length === 0) return null;
            return (
              <div key={section} className="mt-5 first:mt-0">
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">{sections[section]}</h3>
                <ol className="space-y-3">
                  {cards.map((card) => (
                    <Card key={card.hits[0].address} card={card} />
                  ))}
                </ol>
              </div>
            );
          })}
        </Reveal>
      )}
    </>
  );
}

function Counts({ counts }: { counts: AnswerCounts }) {
  const sides = [counts.sunni && t.sunni.replace("{n}", String(counts.sunni)), counts.shia && t.shia.replace("{n}", String(counts.shia))].filter(Boolean);
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {t.counts}: {counts.quran > 0 && plural(counts.quran, t.ayahs)}
      {counts.quran > 0 && counts.hadith > 0 && ", "}
      {counts.hadith > 0 && plural(counts.hadith, t.hadiths)}
      {sides.length > 0 && ` (${sides.join(", ")})`}
    </p>
  );
}

export function Note({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mt-3 flex max-w-3xl gap-3 rounded-xl border bg-background p-3 text-sm">
      {icon}
      <span>{children}</span>
    </p>
  );
}

function Card({ card, around = [], section }: { card: AnswerCard; around?: AroundAyah[]; section?: string }) {
  const [first] = card.hits;
  const quran = first.address.startsWith("quran.");
  const canon = t.canons[first.canon];
  return (
    <li className={cn("p-3 sm:p-5", quran ? "rounded-xl border-4 border-double border-primary/35 bg-background" : "rounded-e-xl border-s-4 border-(--binding-2)/60 bg-background")}>
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <Link href={first.href} className="font-medium" title={t.open}>
          {quran ? `${t.quran} ${card.label}` : card.label}
        </Link>
        {quran && first.title && <span className="text-muted-foreground">{first.title}</span>}
        {canon && <Badge variant="outline">{canon}</Badge>}
        {section && <Badge variant="secondary">{section}</Badge>}
      </div>
      <div className="space-y-3">
        {card.hits.map((hit) => (
          <Text key={hit.address} hit={hit} quran={quran} />
        ))}
      </div>
      {around.some((a) => !a.inside) && (
        <details className="mt-3 text-sm">
          <summary className="min-h-8 cursor-pointer text-muted-foreground">{t.around}</summary>
          <ul className="mt-2 space-y-1.5 border-s-2 ps-3">
            {around.map((a) => (
              <li key={a.address} className={cn(a.inside ? "font-medium" : "text-muted-foreground")}>
                <span className="me-1.5 text-xs tabular-nums">{a.label}</span>
                <TranslationText content={a.text} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

const LONG = 1500;

// A translation stands whole: cut short, it could say something else. Only a
// very long one is folded, and so is the Arabic beside a translation; the
// address above opens the text in full.
function Text({ hit, quran }: { hit: SourceHit; quran: boolean }) {
  const translated = Boolean(hit.translation || hit.hadithTranslation);
  return (
    <div className="space-y-2">
      <p className={cn("ar leading-loose", (translated ? !quran : hit.text.length > LONG) && "line-clamp-6", quran ? "quran text-xl" : "text-lg")} lang="ar" dir="rtl">
        {hit.text}
      </p>
      {hit.translation && (
        <div className="space-y-1.5">
          <TranslationMark by={hit.translator} />
          <p lang={hit.translationLanguage ?? undefined}>
            <TranslationText content={hit.translation} />
          </p>
        </div>
      )}
      {hit.hadithTranslation && (
        <HadithTranslation translation={hit.hadithTranslation} className={hit.hadithTranslation.text.length > LONG ? "[&>p[data-text]]:line-clamp-[16]" : undefined} />
      )}
      {(hit.hadithTranslation?.text.length ?? 0) > LONG && (
        <p className="text-sm">
          <Link href={hit.href}>{t.whole}</Link>
        </p>
      )}
      {!translated && <p className="text-xs text-muted-foreground">{t.noTranslation}</p>}
    </div>
  );
}

// What the assistant says about itself and about the site.
export function SiteReply({ index }: { index: number }) {
  const entry = t.site[index];
  if (!entry) return null;
  return (
    <section className="mt-5 rounded-2xl border bg-card p-4 text-card-foreground sm:p-6">
      <p className="max-w-3xl">{entry.text}</p>
      {entry.href && (
        <p className="mt-3">
          <Link href={entry.href} className="inline-flex items-center gap-1.5 font-medium">
            {entry.link}
            <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </p>
      )}
    </section>
  );
}
