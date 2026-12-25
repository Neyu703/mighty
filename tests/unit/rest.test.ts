import { describe, expect, it } from "vitest";
import { startsRest } from "../../src/core/rest";

const rest = { endsAt: 90_000, totalSeconds: 90, setId: "a" };

describe("startsRest", () => {
  it("is true for the first pause and for the pause of another set", () => {
    expect(startsRest(null, rest)).toBe(true);
    expect(startsRest(rest, { ...rest, setId: "b" })).toBe(true);
  });

  it("is false when the running pause changes or ends", () => {
    expect(startsRest(rest, { ...rest, endsAt: 105_000, totalSeconds: 105 })).toBe(false);
    expect(startsRest(rest, null)).toBe(false);
    expect(startsRest(null, null)).toBe(false);
  });
});
