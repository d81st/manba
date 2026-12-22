// The reader's guesses in the games of the site (claims, phrases), kept in
// this browser only: what a person reads about a religion is not sent to the
// server. The first guess at an item counts.
export type Guesses = Record<string, boolean>; // slug -> guessed right

export const GAMES = ["claims", "phrases"] as const;
export type Game = (typeof GAMES)[number];
const EVENT = "manba:guess";

export function readGuesses(raw: string | null): Guesses {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "boolean")) as Guesses;
  } catch {
    return {};
  }
}

export const addGuess = (guesses: Guesses, slug: string, right: boolean): Guesses => (slug in guesses ? guesses : { ...guesses, [slug]: right });

// The score over the items that are on the site now.
export function scoreOf(guesses: Guesses, slugs: string[]) {
  const answered = slugs.filter((s) => s in guesses);
  return { answered: answered.length, right: answered.filter((s) => guesses[s]).length, next: slugs.find((s) => !(s in guesses)) ?? null };
}

function createStore(key: string) {
  return {
    raw(): string | null {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null; // private mode, storage turned off
      }
    },
    write(guesses: Guesses | null) {
      try {
        if (guesses && Object.keys(guesses).length > 0) window.localStorage.setItem(key, JSON.stringify(guesses));
        else window.localStorage.removeItem(key);
        window.dispatchEvent(new Event(EVENT)); // the same tab gets no "storage" event of its own
      } catch {}
    },
    subscribe(listener: () => void) {
      window.addEventListener("storage", listener);
      window.addEventListener(EVENT, listener);
      return () => {
        window.removeEventListener("storage", listener);
        window.removeEventListener(EVENT, listener);
      };
    },
  };
}

export const guessStores = Object.fromEntries(GAMES.map((game) => [game, createStore(`manba:${game}`)])) as Record<Game, ReturnType<typeof createStore>>;
