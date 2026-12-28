import { describe, expect, it } from "vitest";
import { searchLenient, textMatcher, typosIn, wordsOf } from "../../src/shared/search";

describe("reading what was typed", () => {
  it("takes spelling variants for the same word", () => {
    expect(wordsOf("Schrägbank-Drücken (KH)")).toEqual(wordsOf("schraegbank druecken kh"));
    expect(wordsOf("Farmer’s Développé")).toEqual(["farmers", "developpe"]);
    expect(wordsOf(" – ")).toEqual([]);
  });

  it("counts wrong, missing, extra and swapped letters", () => {
    expect(["bench", "benhc", "bnch", "bbench", "bemch", "ben"].map((word) => typosIn(word, "bench"))).toEqual([
      0, 1, 1, 1, 1, 0,
    ]);
  });
});

describe("textMatcher", () => {
  const found = (query: string, text: string) => [false, true].map((typos) => textMatcher(query, typos)(text));

  it("finds a query as a whole, whatever its spelling", () => {
    expect(found("", "anything")).toEqual([true, true]);
    expect(found("82.5", "82,5 kg next time")).toEqual([true, true]);
    expect(found("rueck", "Unterer Rücken")).toEqual([true, true]);
    expect(found("+", "a+b")).toEqual([true, true]);
    expect(found("+", "a b")).toEqual([false, false]);
  });

  it("forgives typos word by word only when asked to", () => {
    expect(found("shuolder hrut", "the shoulder hurt")).toEqual([false, true]);
    expect(found("pullup hurt", "Pull Up hurt")).toEqual([false, true]);
    expect(found("abc", "abd")).toEqual([false, false]);
    expect(found("2024", "2025")).toEqual([false, false]);
    expect(found("shoulder knee", "the shoulder hurt")).toEqual([false, false]);
  });

  it("answers the same for a text it has seen", () => {
    const contains = textMatcher("legs", false);
    expect([contains("Legs"), contains("Legs"), contains("Push"), contains("Push")]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe("searchLenient", () => {
  it("tries again with typos only when nothing was found", () => {
    expect(searchLenient((typos) => [typos])).toEqual([false]);
    expect(searchLenient((typos) => (typos ? ["close"] : []))).toEqual(["close"]);
  });
});
