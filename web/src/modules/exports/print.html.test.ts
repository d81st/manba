import { describe, expect, it } from "vitest";
import { printHtml } from "./print.html";

const meta = { title: "Вымышленная <тема>", draft: false, builtAt: "" };

// Fictional test data.
describe("printHtml", () => {
  it("escapes every text", () => {
    const html = printHtml([{ kind: "title", text: "a <b> & c" }, { kind: "para", runs: [{ text: "<script>" }] }], meta, "ru");
    expect(html).toContain('<h1 class="title">a &lt;b&gt; &amp; c</h1>');
    expect(html).toContain("<title>Вымышленная &lt;тема&gt;</title>");
    expect(html).not.toContain("<script>");
  });

  it("links the contents to the headings, a part on a page of its own", () => {
    const html = printHtml(
      [
        { kind: "contents", title: "Содержание" },
        { kind: "pageBreak" },
        { kind: "heading", level: 1, text: "Часть" },
        { kind: "heading", level: 2, text: "Тема" },
        { kind: "heading", level: 3, text: "Раздел" },
      ],
      meta,
      "ru",
    );
    expect(html).toContain('<a class="l1" href="#h1">Часть</a><a class="l2" href="#h2">Тема</a>');
    expect(html).toContain('<h2 id="h1" class="page">Часть</h2>');
    expect(html).toContain('<h3 id="h2">Тема</h3>');
    expect(html).toContain("<h4>Раздел</h4>");
  });

  it("sets each script in its direction, the translation under it", () => {
    const html = printHtml(
      [
        { kind: "fragment", ref: "1:1", text: "صدر %~% عجز\n\nنص", muted: true },
        { kind: "fragment", ref: "Место 1:1", text: "מלה", script: "hebrew", translation: "слово" },
        { kind: "fragment", ref: "Место 1:2", text: "λόγος", script: "ltr" },
      ],
      meta,
      "ru",
    );
    expect(html).toContain('<p class="muted ar" lang="ar" xml:lang="ar" dir="rtl">صدر\u2003\u2003عجز</p>');
    expect(html.match(/ lang="ar"/g)).toHaveLength(2);
    expect(html).toContain('<p class="he" lang="he" xml:lang="he" dir="rtl">מלה</p>\n<p class="muted">слово</p>');
    expect(html).toContain('<p class="other" dir="ltr">λόγος</p>');
  });
});
