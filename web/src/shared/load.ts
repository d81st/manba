// Heavy reads (a text search, the assistant, a similarity graph) share the
// database pool with every page. Two at a time, and only one per person, so a
// few repeated searches do not keep the other readers waiting. Counting is in
// this process: the free host runs one. No database here, so it is unit-tested.

export const HEAVY_AT_ONCE = 2;
export const HEAVY_PER_PERSON = 1;
// Building a file (Word, an e-book, the page for printing) holds the whole
// text in memory, the whole encyclopedia for up to a minute: one at a time.
// Counted apart, so a file being built does not close the search.
export const FILES_AT_ONCE = 1;

function limiter(atOnce: number, perPerson: number) {
  const slot = { total: 0, byOwner: new Map<string, number>() };
  return {
    // Returns a function that frees the slot, or null when the person or the
    // process is already at the limit. Calling the function twice frees it once.
    acquire(owner: string): (() => void) | null {
      const mine = slot.byOwner.get(owner) ?? 0;
      if (mine >= perPerson || slot.total >= atOnce) return null;
      slot.byOwner.set(owner, mine + 1);
      slot.total += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        const left = (slot.byOwner.get(owner) ?? 1) - 1;
        if (left <= 0) slot.byOwner.delete(owner);
        else slot.byOwner.set(owner, left);
        slot.total -= 1;
      };
    },
    reset() {
      slot.total = 0;
      slot.byOwner.clear();
    },
  };
}

const heavy = limiter(HEAVY_AT_ONCE, HEAVY_PER_PERSON);
const files = limiter(FILES_AT_ONCE, FILES_AT_ONCE);

export const acquireHeavy = heavy.acquire;
export const acquireFile = files.acquire;

export function resetHeavy() {
  heavy.reset();
  files.reset();
}
