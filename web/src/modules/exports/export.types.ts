// A document to download (Word now; PDF and an e-book later) is first built
// as a list of plain blocks, then drawn by one renderer per format. The
// blocks carry only what the page already shows: no text of the site's own.

// A piece of a paragraph. Arabic pieces are written right to left.
export type Inline = { text: string; arabic?: boolean; bold?: boolean; italic?: boolean };

export type HeadingLevel = 1 | 2 | 3 | 4 | 5;

export type Block =
  | { kind: "title"; text: string }
  // The list of the headings of levels 1 and 2, each a link to its place.
  | { kind: "contents"; title: string }
  | { kind: "heading"; level: HeadingLevel; text: string }
  | { kind: "para"; runs: Inline[]; small?: boolean; muted?: boolean }
  // A fragment of a source in its own words: the Arabic text under its address.
  // A text of another religion may be in Hebrew or Greek, with a translation under it.
  | { kind: "fragment"; ref: string; text: string; muted?: boolean; script?: "ltr" | "hebrew"; translation?: string }
  | { kind: "pageBreak" };

// What the file says about itself: on the first page and in the page header.
export type DocumentMeta = {
  title: string;
  draft: boolean; // drafts carry a mark on every page
  builtAt: string; // date of the build, already formatted
};

// A ready PDF file: printed beforehand, so it carries the day of its printing.
export type PdfInfo = { name: string; size: number; stamp: string; builtAt: Date };

// A work cited in a document and the license of its text.
export type CitedWork = { title: string; source: string; license: string };
