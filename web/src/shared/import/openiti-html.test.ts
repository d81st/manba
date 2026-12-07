import { describe, expect, it } from "vitest";
import { fixBrokenLinks, stripTags } from "./openiti-html.ts";

// Fictional test data in the layout of the OpenITI exports: not real text.
describe("stripTags", () => {
  it("drops stray span tags and keeps the words", () => {
    expect(stripTags("# </span>نص تجريبي.</span>")).toEqual({ text: "# نص تجريبي.", removed: 2 });
  });

  it("drops a link whose opening tag runs over lines, keeping its text in the paragraph", () => {
    const source = ['# قال: <a class="quran"', '~~href="http://example.org/1" target="_blank"', '~~title="تجربة">﴿نص﴾</a> (1).'].join("\n");
    expect(stripTags(source)).toEqual({ text: "# قال: ﴿نص﴾ (1).", removed: 2 });
  });

  it("leaves other angle brackets alone", () => {
    expect(stripTags("# أ < ب").text).toBe("# أ < ب");
  });
});

// Fictional test data in the layout of the al-Kafi export: not real text.
describe("fixBrokenLinks", () => {
  it("keeps the words of a line that a broken opening tag starts, as part of the paragraph", () => {
    const source = ["~~فقال: <", '"سورة: 1">﴿نص أول', "~~نص ثان﴾</a>  ثم قال"].join("\n");
    expect(fixBrokenLinks(source).text).toBe(["~~فقال: ﴿نص أول", "~~نص ثان﴾  ثم قال"].join("\n"));
  });

  it("drops an opening tag inside a line without touching the words before it", () => {
    expect(fixBrokenLinks('~~ثم قرأ هذه الآية <"سورة: 2">﴿نص﴾</a> قال').text).toBe("~~ثم قرأ هذه الآية ﴿نص﴾ قال");
    expect(fixBrokenLinks('~~قول فلان: <a سورة: 3">﴿نص﴾</a>').text).toBe("~~قول فلان: ﴿نص﴾");
  });

  it("handles a tag part that lost its quote, or follows the continuation mark", () => {
    expect(fixBrokenLinks(["# قال:", 'سورة: 4">﴿نص﴾</a>  قال'].join("\n")).text).toBe(["# قال:", "~~﴿نص﴾  قال"].join("\n"));
    expect(fixBrokenLinks('~~"سورة: 5">﴿نص﴾</a> (1).').text).toBe("~~﴿نص﴾ (1).");
  });

  it("leaves lines without links alone", () => {
    const plain = ["# نص", "~~نص آخر (1)"].join("\n");
    expect(fixBrokenLinks(plain)).toEqual({ text: plain, fixed: 0 });
  });
});
