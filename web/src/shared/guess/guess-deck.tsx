"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import { addGuess, type Game, GAMES, guessStores, readGuesses, scoreOf } from "./guess-store";

const t = getMessages().guess;

const useGuesses = (game: Game) => {
  const store = guessStores[game];
  return readGuesses(useSyncExternalStore(store.subscribe, store.raw, () => null));
};

export type DeckItem = { slug: string; label: string };

// A game of guesses: the first item the reader has not guessed ("children"
// draws it), the score, and all the items: with their words, or as numbers
// only ("numbers"), where the words should not stand alone.
export function GuessDeck({
  game,
  items,
  title,
  path,
  numbers = false,
  children,
}: {
  game: Game;
  items: DeckItem[];
  title: string;
  path: (slug: string) => string;
  numbers?: boolean;
  children: (item: DeckItem) => React.ReactNode;
}) {
  const guesses = useGuesses(game);
  const slugs = items.map((i) => i.slug);
  const { next } = scoreOf(guesses, slugs);
  const current = items.find((i) => i.slug === next);
  return (
    <>
      <GuessScore game={game} slugs={slugs} />
      {current ? children(current) : <p className="font-display text-2xl font-semibold">{t.finished}</p>}
      <h2 className="mt-10 mb-2 font-display text-xl font-semibold">{title}</h2>
      <ol className={numbers ? "flex flex-wrap gap-1" : "grid gap-x-8 border-t sm:grid-cols-2"}>
        {items.map((item, i) => {
          const guess = guesses[item.slug];
          return (
            <li key={item.slug}>
              <Link href={path(item.slug)} aria-label={numbers ? String(i + 1) : undefined}
                className={cn("group/star flex text-foreground no-underline", numbers ? "size-11 items-center justify-center" : "h-full items-start gap-3 border-b py-3")}
              >
                <span
                  className={cn(
                    "grid shrink-0 place-items-center rounded-full tabular-nums",
                    numbers ? "size-10 text-sm transition-colors group-hover/star:bg-(--tint) group-hover/star:text-(--tint-ink)" : "size-7 text-xs",
                    guess === undefined ? "bg-(--tint)/12 text-(--tint)" : guess ? "bg-primary text-primary-foreground" : "border-2 border-destructive text-destructive",
                  )}
                >
                  {guess === undefined ? i + 1 : guess ? <Check className="size-4" aria-label={t.guessed} /> : <X className="size-4" aria-label={t.missed} />}
                </span>
                {!numbers && <span className="group-hover/star:text-(--tint)">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

// Nothing is shown until there is a guess.
function GuessScore({ game, slugs }: { game: Game; slugs: string[] }) {
  const { answered, right } = scoreOf(useGuesses(game), slugs);
  if (answered === 0) return null;
  const part = (n: number) => ({ width: `${(n / slugs.length) * 100}%` });
  return (
    <div className="mb-5 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-medium" aria-live="polite">
          {t.score.replace("{right}", String(right)).replace("{answered}", String(answered))}
        </span>
        <span className="text-xs text-muted-foreground">{t.scoreHint}</span>
        <button type="button" className="ms-auto min-h-8 text-xs text-muted-foreground underline" onClick={() => guessStores[game].write(null)}>
          {t.restart}
        </button>
      </p>
      <span aria-hidden className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-muted">
        <span className="bg-primary transition-[width] duration-500" style={part(right)} />
        <span className="bg-destructive/60 transition-[width] duration-500" style={part(answered - right)} />
      </span>
    </div>
  );
}

// On the login page: signing out leaves no trace of what was read here.
export function ForgetGuesses() {
  useEffect(() => GAMES.forEach((game) => guessStores[game].write(null)), []);
  return null;
}

// Remembers the guess the page was opened with.
export function RememberGuess({ game, slug, right }: { game: Game; slug: string; right: boolean }) {
  useEffect(() => {
    const store = guessStores[game];
    const guesses = readGuesses(store.raw());
    if (!(slug in guesses)) store.write(addGuess(guesses, slug, right));
  }, [game, slug, right]);
  return null;
}
