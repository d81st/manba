// Markup of a translation's text (data/sources/sablukov/README.md, quranenc/README.md):
// {words} - words the translator added (not in the original), [[note]] - the
// translator's footnote; a number in brackets right before a note ("[4][[…]]")
// is its mark in the edition. Everything else is text. No imports: the import
// script loads this file under plain Node.
export type TranslationPiece = { kind: "text" | "added" | "note"; text: string; mark?: string };

const NOTE_MARK = /\[\s*\d+\s*\]/;

// The brace that closes the one at "open"; a pair inside belongs to the text.
function closingBrace(content: string, open: number) {
  let depth = 0;
  for (let i = open; i < content.length; i++) {
    if (content[i] === "{") depth++;
    else if (content[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

export function parseTranslation(content: string): TranslationPiece[] {
  const pieces: TranslationPiece[] = [];
  const push = (kind: "text" | "added", text: string) => {
    if (!text) return;
    const last = pieces.at(-1);
    if (last && last.kind === kind) last.text += text;
    else pieces.push({ kind, text });
  };
  // Takes the mark off the end of the text the note follows.
  const takeMark = () => {
    const last = pieces.at(-1);
    const mark = last?.kind === "text" ? last.text.match(new RegExp(`${NOTE_MARK.source}$`))?.[0] : undefined;
    if (!last || !mark) return undefined;
    last.text = last.text.slice(0, -mark.length);
    if (!last.text) pieces.pop();
    return mark;
  };
  let i = 0;
  while (i < content.length) {
    if (content.startsWith("[[", i)) {
      let end = content.indexOf("]]", i + 2);
      if (end > 0) {
        // The note itself may end with a bracket: "[[… [Пример: 1]]]".
        while (content[end + 2] === "]") end++;
        const mark = takeMark();
        pieces.push({ kind: "note", text: content.slice(i + 2, end).trim(), ...(mark && { mark }) });
        i = end + 2;
        continue;
      }
    }
    if (content[i] === "{") {
      const end = closingBrace(content, i);
      if (end > 0) {
        push("added", content.slice(i + 1, end));
        i = end + 1;
        continue;
      }
    }
    const next = [content.indexOf("[[", i + 1), content.indexOf("{", i + 1)].filter((x) => x > 0);
    const stop = next.length ? Math.min(...next) : content.length;
    push("text", content.slice(i, stop));
    i = stop;
  }
  return pieces;
}

// The words as the edition prints them, with the marks of the notes but
// without the notes themselves.
export function translationWords(content: string) {
  return parseTranslation(content)
    .map((p) => (p.kind === "note" ? (p.mark ?? "") : p.text))
    .join("");
}

export function translationPlain(content: string) {
  return translationWords(content).replace(/\s+/g, " ").trim();
}

// Marks up a translation whose edition puts the added words in brackets
// (round, square or curly) and lists the notes apart, one "[4] …" for each
// "[4]" of the text. The brackets stay: the words must not change. Throws when
// the marked text would not give the same words back.
export function markTranslation(text: string, footnotes: string): string {
  const notes = footnotes.trim() ? footnotes.trim().split(/\n(?=\s*\[\s*\d+\s*\])/) : [];
  let out = "";
  let depth = 0;
  let used = 0;
  // The edition has a few pairs of unlike brackets "( … ]", so any closes any.
  for (let i = 0; i < text.length; ) {
    const mark = text.slice(i).match(new RegExp(`^${NOTE_MARK.source}`))?.[0];
    if (mark) {
      if (used === notes.length) throw new Error(`no note for ${mark}`);
      const note = `${mark}[[${notes[used++]}]]`;
      out += depth > 0 ? `}${note}{` : note;
      i += mark.length;
      continue;
    }
    const char = text[i++];
    if ("([{".includes(char) && depth++ === 0) out += "{";
    out += char;
    if (")]}".includes(char) && depth > 0 && --depth === 0) out += "}";
  }
  if (depth !== 0) throw new Error("a bracket is not closed");
  if (used !== notes.length) throw new Error(`${notes.length} notes, ${used} marks`);
  if (translationWords(out) !== text) throw new Error("the markup changed the words");
  const kept = parseTranslation(out).filter((p) => p.kind === "note");
  if (kept.some((p, i) => p.text !== notes[i].trim())) throw new Error("the markup changed a note");
  return out;
}
