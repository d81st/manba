import { describe, expect, it } from "vitest";
import { XMLValidator } from "fast-xml-parser";
import { epubFiles } from "./epub.book";
import type { Block } from "./export.types";

// Fictional test data.
const blocks: Block[] = [
  { kind: "title", text: "Вымышленная <книга>" },
  { kind: "contents", title: "Содержание" },
  { kind: "pageBreak" },
  { kind: "heading", level: 1, text: "Часть" },
  { kind: "para", runs: [{ text: "Введение & " }, { text: "كلمة", arabic: true }] },
  { kind: "heading", level: 2, text: "Тема" },
  { kind: "heading", level: 3, text: "Раздел" },
  { kind: "fragment", ref: "1:1", text: "نص" },
  { kind: "heading", level: 1, text: "Вторая часть" },
];
const meta = { title: "Вымышленная <книга>", draft: false, builtAt: "", id: "urn:uuid:test", locale: "ru", modified: "2026-01-01T00:00:00Z" };
const files = new Map(epubFiles(blocks, meta, { contents: "Содержание", rights: "Права" }).map((f) => [f.path, f.text]));

describe("epubFiles", () => {
  it("writes well-formed XML", () => {
    for (const [path, text] of files) if (!path.endsWith(".css")) expect([path, XMLValidator.validate(text)]).toEqual([path, true]);
  });

  it("starts a chapter at every heading of the first two levels", () => {
    expect([...files.keys()].filter((p) => /c\d+/.test(p))).toEqual(["book/c001.xhtml", "book/c002.xhtml", "book/c003.xhtml"]);
    expect(files.get("book/c002.xhtml")).toContain("<h3>Тема</h3>\n<h4>Раздел</h4>");
    expect(files.get("book/title.xhtml")).toContain("<h1>Вымышленная &lt;книга&gt;</h1>");
  });

  it("nests the topics in their parts in the contents, new and old", () => {
    expect(files.get("book/nav.xhtml")).toMatch(/c001\.xhtml">Часть<\/a><ol><li><a href="c002\.xhtml">Тема<\/a><\/li><\/ol><\/li>/);
    expect(files.get("book/toc.ncx")!.match(/<navPoint /g)).toHaveLength(4);
  });

  it("lists every chapter in the package, the contents after the title", () => {
    const opf = files.get("book/content.opf")!;
    expect([...opf.matchAll(/idref="([^"]+)"/g)].map((m) => m[1])).toEqual(["title", "nav", "c001", "c002", "c003"]);
  });
});
