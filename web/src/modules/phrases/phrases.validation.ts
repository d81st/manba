// The form of a phrase in the admin panel (migration 122).
import { ANSWER_STATUSES, type AnswerStatus } from "@/modules/assistant";
import { parseExternalRef } from "@/shared/addresses/external";
import { parseRefs } from "@/shared/addresses/refs";

export type PhraseInput = {
  slug: string;
  address: string;
  excerpt: string;
  near: string[];
  note: string;
  noteEn: string;
  hard: boolean;
  status: AnswerStatus;
};

type Raw = Record<Exclude<keyof PhraseInput, "hard">, string> & { hard: boolean };

const SLUG = /^[a-z][a-z0-9-]{0,60}$/;

// "2:255, Бухари 1, От Матфея 5:38" -> machine addresses; null if one is not understood.
export function parsePlaces(text: string): string[] | null {
  const list: string[] = [];
  for (const part of text.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)) {
    const external = parseExternalRef(part);
    if (external) {
      list.push(...external);
      continue;
    }
    const { addresses, invalid } = parseRefs(part);
    if (invalid.length || addresses.length === 0) return null;
    list.push(...addresses);
  }
  return [...new Set(list)];
}

// The words of a translation without the marks of the translator's additions
// ("{[…]}"), as the phrase is compared with them.
export const plainWords = (text: string) => text.replace(/\{\[|\]\}/g, "").replace(/\s+/g, " ").trim();

export function checkPhraseInput(raw: Raw): { input: PhraseInput; problem?: string } {
  const [address, ...others] = parsePlaces(raw.address) ?? [];
  const near = parsePlaces(raw.near);
  const status = ANSWER_STATUSES.find((s) => s === raw.status);
  const input: PhraseInput = {
    slug: raw.slug.trim().toLowerCase(),
    address: address ?? "",
    excerpt: plainWords(raw.excerpt).slice(0, 300),
    near: (near ?? []).filter((a) => a !== address).slice(0, 6),
    note: raw.note.trim().slice(0, 400),
    noteEn: raw.noteEn.trim().slice(0, 400),
    hard: raw.hard,
    status: status ?? "draft",
  };
  const problem = !SLUG.test(input.slug) ? "slug" : !address || others.length || !near ? "refs" : !input.excerpt ? "excerpt" : !status ? "invalid" : undefined;
  return { input, problem };
}
