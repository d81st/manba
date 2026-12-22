import { describe, expect, it } from "vitest";
import { docxBody, xmlText } from "./docx.body";

// Fictional test data.
describe("docxBody", () => {
  it("escapes the text and drops what XML does not allow", () => {
    expect(xmlText("a < b & c\u0002 > d")).toBe("a &lt; b &amp; c &gt; d");
  });

  it("links the contents to the headings of the first two levels", () => {
    const xml = docxBody([
      { kind: "contents", title: "Содержание" },
      { kind: "heading", level: 1, text: "Часть" },
      { kind: "heading", level: 2, text: "Тема" },
      { kind: "heading", level: 3, text: "Раздел" },
    ]);
    const anchors = [...xml.matchAll(/w:anchor="([^"]+)"/g)].map((m) => m[1]);
    const names = [...xml.matchAll(/w:bookmarkStart w:id="\d+" w:name="([^"]+)"/g)].map((m) => m[1]);
    expect(anchors).toEqual(["_Toc1", "_Toc2"]);
    expect(names).toEqual(anchors);
    // The field opens and closes once, also with a single entry.
    for (const type of ["begin", "separate", "end"]) expect(xml.split(`fldCharType="${type}"`)).toHaveLength(2);
  });

  it("writes a fragment right to left, a paragraph for each of its own, verse halves apart", () => {
    const xml = docxBody([{ kind: "fragment", ref: "Книга 1:1", text: "نص\n\nصدر %~% عجز" }]);
    expect(xml.match(/<w:bidi\/>/g)).toHaveLength(2);
    expect(xml).toContain("صدر\u2003\u2003عجز");
    expect(xml).not.toContain("%~%");
  });

  it("starts a new page with the paragraph after a page break", () => {
    const xml = docxBody([{ kind: "pageBreak" }, { kind: "heading", level: 1, text: "Часть" }]);
    expect(xml).toContain('<w:pStyle w:val="Heading1"/><w:pageBreakBefore/>');
  });
});
