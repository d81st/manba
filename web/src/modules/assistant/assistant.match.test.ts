import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildIndex, matchQuestion, matchStems, type Phrased } from "./assistant.match";

// The prepared questions as migration 118 loads them.
const sql = readFileSync(join(process.cwd(), "../db/migrations/118_assistant_answers.sql"), "utf8");
const strings = (list: string) => [...list.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replaceAll("''", "'"));
const bank: Phrased[] = [...sql.matchAll(/^ {2}\(('[a-z0-9-]+', '(?:[^']|'')+', '(?:[^']|'')+'), ARRAY\[(.*)\]::text\[\],$/gm)].map((m) => {
  const [slug, question, english] = strings(m[1]);
  return { slug, phrases: [question, english, ...strings(m[2])] };
});
const index = buildIndex(bank);
const ask = (question: string, after?: string) => matchQuestion(index, question, after);

describe("matchStems", () => {
  it("brings the forms of a word together and drops the words without a subject", () => {
    expect(matchStems("молиться")).toEqual(matchStems("молятся"));
    expect(matchStems("Можно ли мусульманам есть свинину?")).toEqual(matchStems("свинину"));
    expect(matchStems("сунна")).not.toEqual(matchStems("сунниты"));
    expect(matchStems("что сказано в 9:29 о джизье")).toEqual(matchStems("джизья"));
  });
});

describe("matchQuestion", () => {
  it("reads the whole list and finds every wording of it", () => {
    expect(bank.length).toBeGreaterThan(80);
    for (const { slug, phrases } of bank) for (const phrase of phrases) expect([phrase, ask(phrase).answers[0]]).toEqual([phrase, slug]);
  });

  it.each([
    ["почему мусульмане не едят свинину", "pork"],
    ["чем шииты отличаются от суннитов", "sunni-shia"],
    ["что мне делать если муж меня бьет", "beating-wife"],
    ["как мне принять ислам", "become-muslim"],
    ["есть ли жизнь после смерти", "death"],
    ["должна ли женщина носить платок", "hijab"],
    ["как ислам относится к лгбт", "homosexuality"],
    ["убивают ли за выход из ислама", "leaving-islam"],
    ["можно ли взять ипотеку", "riba"],
    ["сколько лет было аише когда она вышла замуж", "aisha-age"],
    ["can a husband hit his wife", "beating-wife"],
    ["sunni vs shia", "sunni-shia"],
  ])("recognises another wording: %s", (question, slug) => {
    expect(ask(question).answers).toEqual([slug]);
  });

  it.each([
    ["алкаголь", "alcohol"],
    ["джихат", "jihad"],
    ["сабака в доме", "dogs"],
  ])("forgives a typing mistake: %s", (question, slug) => {
    expect(ask(question).answers).toEqual([slug]);
  });

  it("hears that a person is in trouble", () => {
    // Words of support and comfort first, not the texts about the punishment.
    expect(ask("я больше не хочу жить").answers).toEqual(["grief"]);
    expect(ask("я хочу умереть").answers).toEqual(["grief"]);
    expect(ask("что ислам говорит о самоубийстве").answers).toEqual(["suicide"]);
    expect(ask("как жить").answers).toEqual([]);
  });

  it("answers two questions asked together", () => {
    expect(ask("можно ли есть свинину и пить вино").answers.toSorted()).toEqual(["alcohol", "pork"]);
  });

  it("reads a short question as going on with the one before", () => {
    expect(ask("а для женщин?", "hijab")).toMatchObject({ answers: ["hijab"], rest: matchStems("женщин") });
    expect(ask("а дочери?", "inheritance").answers).toEqual(["inheritance"]);
    expect(ask("а собаки?", "pork").answers).toEqual(["dogs"]);
  });

  it("offers near questions when it is not sure, and stays silent on the rest", () => {
    expect(ask("сколько жён и почему")).toMatchObject({ answers: ["polygamy"] });
    expect(ask("почему умирают дети").answers).toEqual([]);
    expect(ask("почему умирают дети").maybe).toContain("children");
    for (const other of ["рецепт борща", "кто президент", "почему идёт дождь", "Ибн Сина"]) expect(ask(other)).toMatchObject({ answers: [], maybe: [] });
  });
});
