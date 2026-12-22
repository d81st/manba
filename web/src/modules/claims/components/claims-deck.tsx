"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import { addGuess, guessStore, readGuesses, scoreOf } from "../claims.score";
import type { ClaimLink } from "../claims.types";
import { claimPath, ClaimQuestion } from "./claim-question";

const t = getMessages().claims;

const useGuesses = () => readGuesses(useSyncExternalStore(guessStore.subscribe, guessStore.raw, () => null));

// The first claim the reader has not guessed, the score, and all the claims.
export function ClaimsDeck({ claims }: { claims: ClaimLink[] }) {
  const guesses = useGuesses();
  const { next } = scoreOf(guesses, claims.map((c) => c.slug));
  const current = claims.find((c) => c.slug === next);
  return (
    <>
      <ClaimScore slugs={claims.map((c) => c.slug)} />
      {current ? <ClaimQuestion claim={current} /> : <p className="font-display text-2xl font-semibold">{t.finished}</p>}
      <h2 className="mt-10 mb-2 font-display text-xl font-semibold">{t.all}</h2>
      <ol className="grid gap-x-8 border-t sm:grid-cols-2">
        {claims.map((claim, i) => {
          const guess = guesses[claim.slug];
          return (
            <li key={claim.slug}>
              <Link href={claimPath(claim.slug)} className="group/star flex h-full items-start gap-3 border-b py-3 text-foreground no-underline">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-xs tabular-nums",
                    guess === undefined ? "bg-(--tint)/12 text-(--tint)" : guess ? "bg-primary text-primary-foreground" : "border-2 border-destructive text-destructive",
                  )}
                >
                  {guess === undefined ? i + 1 : guess ? <Check className="size-4" aria-label={t.guessed} /> : <X className="size-4" aria-label={t.missed} />}
                </span>
                <span className="group-hover/star:text-(--tint)">{claim.claim}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

// Nothing is shown until there is a guess.
export function ClaimScore({ slugs }: { slugs: string[] }) {
  const { answered, right } = scoreOf(useGuesses(), slugs);
  if (answered === 0) return null;
  const part = (n: number) => ({ width: `${(n / slugs.length) * 100}%` });
  return (
    <div className="mb-5 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-medium" aria-live="polite">
          {t.score.replace("{right}", String(right)).replace("{answered}", String(answered))}
        </span>
        <span className="text-xs text-muted-foreground">{t.scoreHint}</span>
        <button type="button" className="ms-auto min-h-8 text-xs text-muted-foreground underline" onClick={() => guessStore.write(null)}>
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
  useEffect(() => guessStore.write(null), []);
  return null;
}

// Remembers the guess the page was opened with.
export function RememberGuess({ slug, right }: { slug: string; right: boolean }) {
  useEffect(() => {
    const guesses = readGuesses(guessStore.raw());
    if (!(slug in guesses)) guessStore.write(addGuess(guesses, slug, right));
  }, [slug, right]);
  return null;
}
