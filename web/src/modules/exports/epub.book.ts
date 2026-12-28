import type { Block, DocumentMeta, HeadingLevel } from "./export.types";
import { bodyHtml, htmlText } from "./html.blocks";

// The blocks as an e-book: the files of an EPUB 3 archive by their paths
// (server/epub.render.ts packs them). Every heading of levels 1 and 2 starts
// a chapter in a file of its own, so a reading device never has to open the
// whole encyclopedia at once.

const CHAPTER_LEVELS = 2;

export type EpubLabels = { contents: string; rights: string };
export type EpubMeta = DocumentMeta & {
  id: string; // stays the same for every build of one book
  locale: string;
  modified: string; // "2026-12-22T05:00:00Z"
};

type Chapter = { file: string; title: string; level: HeadingLevel; html: string[] };

const STYLE = `@font-face { font-family: "Amiri Quran"; src: url(fonts/amiri-quran.woff2); unicode-range: U+0020-0021, U+00A0, U+060C, U+0615, U+0617-061B, U+061E-061F, U+0621-063A, U+0640-0658, U+065C, U+0660-0669, U+066E-0671, U+067A, U+06A1, U+06BA, U+06CC, U+06D6-06ED, U+06F0-06F9, U+08F0-08F3, U+200C-200E, U+FD3E-FD3F, U+FDFA, U+FDFD; }
body { line-height: 1.45; margin: 0 4%; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.1em 0 .4em; text-align: start; page-break-after: avoid; break-after: avoid; }
h1 { font-size: 1.6em; } h2 { font-size: 1.35em; } h3 { font-size: 1.15em; } h4, h5, h6 { font-size: 1em; }
h6 { font-weight: normal; font-style: italic; }
p { margin: 0 0 .6em; text-indent: 0; }
.small { font-size: .85em; } .muted { opacity: .75; }
.ref { font-size: .8em; opacity: .75; margin: .8em 0 .1em; page-break-after: avoid; break-after: avoid; }
.ar { font-family: "Amiri Quran", serif; }
p.ar { font-size: 1.35em; line-height: 2; text-align: right; }
p.he { font-size: 1.2em; line-height: 1.7; text-align: right; }
nav ol { list-style: none; padding-inline-start: 1em; } nav li { margin: .3em 0; }
`;

function page(title: string, body: string, locale: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${locale}" xml:lang="${locale}">
<head><meta charset="utf-8"/><title>${htmlText(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
${body}
</body>
</html>`;
}

function chaptersOf(blocks: Block[], meta: EpubMeta): Chapter[] {
  // What stands before the first heading is the title page.
  const chapters: Chapter[] = [{ file: "title.xhtml", title: meta.title, level: 1, html: [] }];
  for (const block of blocks) {
    if (block.kind === "heading" && block.level <= CHAPTER_LEVELS) {
      const file = `c${String(chapters.length).padStart(3, "0")}.xhtml`;
      chapters.push({ file, title: block.text, level: block.level, html: [] });
    }
    const { html } = chapters.at(-1)!;
    if (block.kind === "title") html.push(`<h1>${htmlText(block.text)}</h1>`);
    else if (block.kind === "heading") html.push(`<h${block.level + 1}>${htmlText(block.text)}</h${block.level + 1}>`);
    // The contents are a page of the book itself, page breaks its chapters.
    else if (block.kind === "para" || block.kind === "fragment") html.push(bodyHtml(block));
  }
  return chapters;
}

type Entry = { chapter: Chapter; children: Entry[] };

function treeOf(chapters: Chapter[]): Entry[] {
  const tree: Entry[] = [];
  for (const chapter of chapters) {
    const entry = { chapter, children: [] };
    const parent = tree.at(-1);
    if (chapter.level > 1 && parent) parent.children.push(entry);
    else tree.push(entry);
  }
  return tree;
}

function navList(entries: Entry[]): string {
  return `<ol>${entries
    .map((e) => `<li><a href="${e.chapter.file}">${htmlText(e.chapter.title)}</a>${e.children.length ? navList(e.children) : ""}</li>`)
    .join("\n")}</ol>`;
}

// The older form of the contents, for devices that read EPUB 2.
function ncx(entries: Entry[], meta: EpubMeta): string {
  let order = 0;
  const points = (list: Entry[]): string =>
    list
      .map((e) => {
        order += 1;
        return `<navPoint id="n${order}" playOrder="${order}"><navLabel><text>${htmlText(e.chapter.title)}</text></navLabel><content src="${e.chapter.file}"/>${points(e.children)}</navPoint>`;
      })
      .join("\n");
  const depth = entries.some((e) => e.children.length) ? 2 : 1;
  return `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="${meta.locale}">
<head><meta name="dtb:uid" content="${meta.id}"/><meta name="dtb:depth" content="${depth}"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>
<docTitle><text>${htmlText(meta.title)}</text></docTitle>
<navMap>${points(entries)}</navMap>
</ncx>`;
}

function opf(chapters: Chapter[], meta: EpubMeta, labels: EpubLabels): string {
  const idOf = (c: Chapter) => c.file.replace(".xhtml", "");
  const [title, ...rest] = chapters;
  return `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${meta.locale}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${meta.id}</dc:identifier>
<dc:title>${htmlText(meta.title)}</dc:title>
<dc:language>${meta.locale}</dc:language>
<dc:publisher>Manba</dc:publisher>
<dc:rights>${htmlText(labels.rights)}</dc:rights>
<meta property="dcterms:modified">${meta.modified}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="style" href="style.css" media-type="text/css"/>
<item id="font" href="fonts/amiri-quran.woff2" media-type="font/woff2"/>
${chapters.map((c) => `<item id="${idOf(c)}" href="${c.file}" media-type="application/xhtml+xml"/>`).join("\n")}
</manifest>
<spine toc="ncx">
${[idOf(title), "nav", ...rest.map(idOf)].map((id) => `<itemref idref="${id}"/>`).join("\n")}
</spine>
</package>`;
}

export function epubFiles(blocks: Block[], meta: EpubMeta, labels: EpubLabels): { path: string; text: string }[] {
  const chapters = chaptersOf(blocks, meta);
  const tree = treeOf(chapters);
  const contents = `<nav epub:type="toc" id="toc"><h1>${htmlText(labels.contents)}</h1>${navList(tree)}</nav>`;
  return [
    {
      path: "META-INF/container.xml",
      text: '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    },
    { path: "book/content.opf", text: opf(chapters, meta, labels) },
    { path: "book/nav.xhtml", text: page(labels.contents, contents, meta.locale) },
    { path: "book/toc.ncx", text: ncx(tree, meta) },
    { path: "book/style.css", text: STYLE },
    ...chapters.map((c) => ({ path: `book/${c.file}`, text: page(c.title, c.html.join("\n"), meta.locale) })),
  ];
}
