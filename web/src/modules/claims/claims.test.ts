import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addGuess, readGuesses, scoreOf } from "./claims.score";
import { VERDICTS } from "./claims.types";
import { checkClaimInput } from "./claims.validation";

describe("the score", () => {
  it("counts the first guess only, and only the claims on the site", () => {
    const guesses = addGuess(addGuess({}, "a", false), "a", true);
    expect(guesses).toEqual({ a: false });
    expect(scoreOf({ a: false, b: true, gone: true }, ["a", "b", "c"])).toEqual({ answered: 2, right: 1, next: "c" });
    expect(scoreOf({ a: true }, ["a"]).next).toBeNull();
  });

  it("survives a spoilt record", () => {
    expect(readGuesses("not json")).toEqual({});
    expect(readGuesses('["a"]')).toEqual({});
    expect(readGuesses('{"a": true, "b": "yes"}')).toEqual({ a: true });
  });
});

describe("checkClaimInput", () => {
  // Made-up claim.
  const raw = {
    slug: "Example", claim: "вымышленное утверждение", claimEn: "", verdict: "quran", note: "", noteEn: "", searched: "", topic: "",
    status: "review", direct: "2:219", limits: "", context: "2:219, 5:90", hard: false,
  };
  it("reads the form, an address once", () => {
    const { input, problem } = checkClaimInput(raw);
    expect(problem).toBeUndefined();
    expect(input.refs).toEqual([{ section: "direct", address: "quran.2.219" }, { section: "context", address: "quran.5.90" }]);
  });
  it("wants a text under a verdict, and the words looked for under «not found»", () => {
    expect(checkClaimInput({ ...raw, direct: "" }).problem).toBe("refs");
    expect(checkClaimInput({ ...raw, direct: "", status: "draft" }).problem).toBeUndefined();
    expect(checkClaimInput({ ...raw, verdict: "absent", direct: "" }).problem).toBe("searched");
    expect(checkClaimInput({ ...raw, verdict: "absent", direct: "", searched: "كلمة" }).problem).toBeUndefined();
    expect(checkClaimInput({ ...raw, verdict: "true" }).problem).toBe("invalid");
  });
});

// The list of migration 121: every verdict must stand on something.
describe("the first claims", () => {
  const sql = readFileSync(join(process.cwd(), "../db/migrations/121_claims.sql"), "utf8");
  const claims = [...sql.matchAll(/^ {2}\('([a-z0-9-]+)', '([a-z]+)', '((?:[^']|'')+)', '/gm)].map(([, slug, verdict, claim]) => ({ slug, verdict, claim }));
  const refs = [...sql.matchAll(/\('([a-z0-9-]+)', \d+, '(direct|limits|context)', '([a-z_.0-9]+)'\)/g)].map(([, slug, section, address]) => ({ slug, section, address }));
  const direct = (slug: string) => refs.filter((r) => r.slug === slug && r.section === "direct").map((r) => r.address.startsWith("quran."));

  it("reads the whole list", () => {
    expect(claims).toHaveLength(56);
    for (const verdict of VERDICTS) expect(claims.some((c) => c.verdict === verdict)).toBe(true);
    for (const { claim } of claims) expect(claim).not.toMatch(/[?.]$/);
  });

  it("puts an ayah under «Quran», no ayah under «hadith», nothing under «absent»", () => {
    for (const { slug, verdict } of claims) {
      const own = direct(slug);
      if (verdict === "quran") expect([slug, own[0]]).toEqual([slug, true]);
      if (verdict === "hadith") expect([slug, own.length > 0, own.includes(true)]).toEqual([slug, true, false]);
      if (verdict === "absent") expect([slug, own]).toEqual([slug, []]);
    }
  });
});
