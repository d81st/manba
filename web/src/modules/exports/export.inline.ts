import type { Inline } from "./export.types";

// Letters of the Arabic script (with harakat and presentation forms).
const A = "\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF";
// A run starts and ends with an Arabic letter; spaces, digits and punctuation
// between Arabic words stay inside it, so the words keep their order.
const RUN = new RegExp(`[${A}](?:[${A}\\s\\d.,:;!?()\\[\\]\\-–—]*[${A}])?`, "gu");

// A text of mixed Russian (or English) and Arabic split into pieces, each
// Arabic piece marked so the renderer writes it right to left.
export function splitArabic(text: string): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  for (const m of text.matchAll(RUN)) {
    const start = m.index ?? 0;
    if (start > at) out.push({ text: text.slice(at, start) });
    out.push({ text: m[0], arabic: true });
    at = start + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

export function isArabic(text: string): boolean {
  return new RegExp(`[${A}]`, "u").test(text);
}

// Paragraphs as the page splits them: by an empty line.
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
