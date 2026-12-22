// The reader's guesses in the games of the site (claims, phrases). The first
// guess at an item counts.
import { localStore, readRecord } from "../local-store";

export type Guesses = Record<string, boolean>; // slug -> guessed right

export type Game = "claims" | "phrases";
export const guessStores = { claims: localStore("manba:claims"), phrases: localStore("manba:phrases") };

export const readGuesses = (raw: string | null): Guesses => readRecord(raw, (v): v is boolean => typeof v === "boolean");

export const addGuess = (guesses: Guesses, slug: string, right: boolean): Guesses => (slug in guesses ? guesses : { ...guesses, [slug]: right });

// The score over the items that are on the site now.
export function scoreOf(guesses: Guesses, slugs: string[]) {
  const answered = slugs.filter((s) => s in guesses);
  return { answered: answered.length, right: answered.filter((s) => guesses[s]).length, next: slugs.find((s) => !(s in guesses)) ?? null };
}
