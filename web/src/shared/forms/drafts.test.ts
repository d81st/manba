import { describe, expect, it } from "vitest";
import { parseDraft } from "./drafts";
import { baseRevision, editState } from "./revision";

const DAY = 86_400_000;

describe("parseDraft", () => {
  const draft = { data: '{"title":"вымышленный текст"}', base: "12", at: 100 * DAY };
  it("reads what was written", () => {
    expect(parseDraft(JSON.stringify(draft), 101 * DAY)).toEqual({ ...draft, sent: false });
    expect(parseDraft(JSON.stringify({ ...draft, sent: true }), 101 * DAY)?.sent).toBe(true);
  });
  it("forgets an old or spoilt draft", () => {
    expect(parseDraft(JSON.stringify(draft), 131 * DAY)).toBeNull();
    for (const raw of [null, "", "{", "[]", '{"data":1,"base":"1","at":1}']) expect(parseDraft(raw, DAY)).toBeNull();
  });
});

describe("the revision of a form", () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData();
    for (const [name, value] of Object.entries(values)) data.set(name, value);
    return data;
  };
  it("is the one the form was opened with, or the one it was told to save over", () => {
    expect(baseRevision(form({ revision: "12" }))).toBe("12");
    expect(baseRevision(form({ revision: "12", over: "15" }))).toBe("15");
    // An old form without a revision never passes for a fresh one.
    expect(baseRevision(form({}))).toBe("");
  });
  it("a conflict is neither saved nor a mistake in the fields", () => {
    const conflict = { by: "a", at: "", revision: "15" };
    expect(editState({ problems: [], conflict })).toEqual({ problems: [], conflict });
    expect(editState({ problems: [], id: 1, revision: "16" })).toEqual({ problems: [], saved: true, revision: "16" });
  });
});
