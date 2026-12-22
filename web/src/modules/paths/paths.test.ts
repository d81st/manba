import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { minutesOf, nextStep, passSteps, readProgress } from "./paths.progress";
import { checkPathInput, MAX_STEPS, parseSteps } from "./paths.validation";

describe("progress", () => {
  it("only grows, and goes on from the first step not passed", () => {
    expect(passSteps({ a: 3 }, "a", 2)).toEqual({ a: 3 });
    expect(passSteps({ a: 3 }, "b", 1)).toEqual({ a: 3, b: 1 });
    expect([nextStep(0, 6), nextStep(4, 6), nextStep(6, 6)]).toEqual([1, 5, 1]);
  });
  it("survives a spoilt record", () => {
    expect(readProgress("{")).toEqual({});
    expect(readProgress('{"a": 2, "b": "3", "c": -1, "d": 1.5}')).toEqual({ a: 2 });
  });
  it("counts at least a minute", () => {
    expect([minutesOf(10), minutesOf(453), minutesOf(908)]).toEqual([1, 3, 5]);
  });
});

describe("checkPathInput", () => {
  // Made-up path.
  const raw = { slug: "example", title: "Вымышленный путь", titleEn: "", steps: "Первый | 3:45, Бухари 3 | First\n\nВторой | 96:1-2", answers: "jesus, mary", status: "review", hard: false };
  it("reads one step per line", () => {
    const { input, problem } = checkPathInput(raw);
    expect(problem).toBeUndefined();
    expect(input.steps).toEqual([
      { heading: "Первый", headingEn: "First", addresses: ["quran.3.45", "bukhari.3"] },
      { heading: "Второй", headingEn: "", addresses: ["quran.96.1", "quran.96.2"] },
    ]);
  });
  it("names the mistake", () => {
    expect(parseSteps("Без адреса")).toBeNull();
    expect(checkPathInput({ ...raw, steps: "" }).problem).toBe("steps");
    expect(checkPathInput({ ...raw, steps: "Шаг | просто слова" }).problem).toBe("steps");
    expect(checkPathInput({ ...raw, steps: Array(MAX_STEPS + 1).fill("Шаг | 3:45").join("\n") }).problem).toBe("steps");
    expect(checkPathInput({ ...raw, title: " " }).problem).toBe("title");
  });
});

describe("the first paths", () => {
  const read = (name: string) => readFileSync(join(process.cwd(), "../db/migrations", name), "utf8");
  const sql = read("123_paths.sql");
  const steps = [...sql.matchAll(/^ {2}\('([a-z-]+)', (\d+), '/gm)].map(([, slug, n]) => ({ slug, n: Number(n) }));
  const paths = [...sql.matchAll(/^ {4}\('([a-z-]+)', '.+', '.+', (?:true|false), ARRAY\[(.+)\], \d+\)/gm)].map(([, slug, answers]) => ({ slug, answers: [...answers.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]) }));
  it("have six or seven steps each and lead to questions the assistant knows", () => {
    expect(paths).toHaveLength(10);
    const known = read("118_assistant_answers.sql");
    for (const { slug, answers } of paths) {
      expect([6, 7]).toContain(steps.filter((s) => s.slug === slug).length);
      for (const answer of answers) expect([slug, answer, known.includes(`\n  ('${answer}', '`)]).toEqual([slug, answer, true]);
    }
  });
});
