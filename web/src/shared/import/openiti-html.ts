// Some OpenITI exports keep pieces of the web page they were taken from:
// stray "</span>" tags (Mizan al-i'tidal, al-Furusiyya) and links around
// Quran quotations and book names (al-Irshad, from qadatona.org), whose
// opening tag may run over several lines of the file. This drops the tags and
// keeps the words between them; an opening tag broken over lines is removed
// with its line breaks, so the text after it stays in the same paragraph.
export function stripTags(text: string): { text: string; removed: number } {
  let removed = 0;
  const out = text.replace(/<\/?(?:a|span)\b[^>]*>/g, () => {
    removed += 1;
    return "";
  });
  return { text: out, removed };
}

// The al-Kafi export (Shia001122Vols) keeps links around some Quran
// quotations whose opening tag broke over lines: the tag's attribute part
// ("التوبة: 111">) starts a line of its own without the "~~" of a continued
// paragraph, so a reader of the layout drops that line and the words of the
// ayah on it. This turns such a line into a continuation, keeping the words,
// and drops what is left of the tags: "<a" or "<" at a line's end, an opening
// tag inside a line, and "</a>".
export function fixBrokenLinks(text: string): { text: string; fixed: number } {
  let fixed = 0;
  const count = (to: string) => () => {
    fixed += 1;
    return to;
  };
  const out = text
    // An opening tag inside a line first, so that the next step sees only
    // the lines a broken tag starts.
    .replace(/<a?\s*[^<>\n]*">(?=﴿)/g, count(""))
    .replace(/^(?:~~)?[^\n#~﴿]*?">(?=﴿)/gm, count("~~"))
    .replace(/[ \t]*<a?[ \t]*$/gm, count(""))
    .replace(/<\/a>/g, count(""));
  return { text: out, fixed };
}
