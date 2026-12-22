import { describe, expect, it } from "vitest";
import { renderDocx } from "./docx.render";
import { readZipText } from "./zip.read";

// Fictional test data.
describe("renderDocx", () => {
  it("puts the body into a whole Word file with the header, the footer and the page", async () => {
    const meta = { title: "Вымышленная тема", draft: true, builtAt: "" };
    const file = await renderDocx([{ kind: "title", text: "Вымышленная тема" }], meta, { page: "Страница", draftMark: "ЧЕРНОВИК" });
    const body = readZipText(file, "word/document.xml");
    expect(body).not.toContain("manba-body");
    expect(body).toContain('<w:pStyle w:val="Title"/>');
    expect(body).toMatch(/<w:headerReference [^>]*r:id="[^"]+"/);
    expect(body).toMatch(/<w:footerReference [^>]*r:id="[^"]+"/);
    expect(body.endsWith("</w:body></w:document>")).toBe(true);
    expect(readZipText(file, "word/header1.xml")).toContain("ЧЕРНОВИК · Вымышленная тема");
  });
});
