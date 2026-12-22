import { BookOpen, BookText, type LucideIcon, ScrollText } from "lucide-react";
import Link from "next/link";
import { getMessages } from "@/shared/i18n";
import { Motif } from "@/shared/ui/motif";
import { type Origin, ORIGINS, type PhraseLink } from "../phrases.types";

const t = getMessages().phrases;

export const ORIGIN_ICONS: Record<Origin, LucideIcon> = { quran: BookOpen, hadith: ScrollText, bible: BookText };

export const phrasePath = (slug: string, guess?: Origin | "show") => `/phrases/${slug}${guess ? `?guess=${guess}` : ""}`;

// A phrase and the three books to guess from. Plain links, so the page works
// before its scripts load.
export function PhraseQuestion({ phrase, label, heading = "h2" }: { phrase: PhraseLink; label?: string; heading?: "h1" | "h2" }) {
  const Heading = heading;
  return (
    <section data-tint="work" data-phrase={phrase.slug} className="relative isolate overflow-hidden rounded-3xl bg-(--tint)/12 px-5 py-8 text-center sm:px-10 sm:py-14">
      <Motif name="pages" className="absolute inset-0 -z-10 size-full text-(--tint) opacity-15" />
      {label && <p className="mb-4 text-sm font-medium text-(--tint)">{label}</p>}
      <Heading className="mx-auto max-w-3xl font-display text-2xl leading-snug font-semibold text-balance sm:text-4xl sm:leading-tight" lang="ru">
        «…{phrase.phrase}…»
      </Heading>
      {phrase.hard && <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">{t.hardQuestion}</p>}
      <p className="mt-7 text-sm text-muted-foreground">{t.where}</p>
      <ul className="mx-auto mt-2 grid max-w-2xl gap-2 sm:grid-cols-3">
        {ORIGINS.map((origin) => {
          const Icon = ORIGIN_ICONS[origin];
          return (
            <li key={origin}>
              <Link
                href={phrasePath(phrase.slug, origin)}
                className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border-2 border-transparent bg-card px-4 py-2.5 text-lg font-medium text-foreground no-underline shadow-sm transition hover:-translate-y-0.5 hover:border-(--tint)"
              >
                <Icon className="size-5 shrink-0 text-(--tint)" aria-hidden />
                {t.guesses[origin]}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm">
        <Link href={phrasePath(phrase.slug, "show")} className="text-muted-foreground">
          {t.show}
        </Link>
      </p>
    </section>
  );
}
