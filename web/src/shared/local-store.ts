// Small records kept in this browser only: guesses of the games, passed steps.
// What a person reads about a religion is not sent to the server, and signing
// out clears it (forgetAll on the login page).
const KEYS = ["manba:claims", "manba:phrases", "manba:paths"] as const;
export type LocalKey = (typeof KEYS)[number];
const EVENT = "manba:local";

export function localStore(key: LocalKey) {
  return {
    raw(): string | null {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null; // private mode, storage turned off
      }
    },
    write(record: Record<string, unknown> | null) {
      try {
        if (record && Object.keys(record).length > 0) window.localStorage.setItem(key, JSON.stringify(record));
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

// A stored record with only the values of the expected kind; {} if it is spoilt.
export function readRecord<T>(raw: string | null, valid: (value: unknown) => value is T): Record<string, T> {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, T] => valid(entry[1])));
  } catch {
    return {};
  }
}

export const forgetAll = () => KEYS.forEach((key) => localStore(key).write(null));
