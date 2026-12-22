import { describe, expect, it } from "vitest";
import { addGuess, readGuesses, scoreOf } from "./guess-store";

describe("the score", () => {
  it("counts the first guess only, and only the items on the site", () => {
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
