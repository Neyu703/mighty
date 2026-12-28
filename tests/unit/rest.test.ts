import { describe, expect, it } from "vitest";
import { restClock, startsRest } from "../../src/core/rest";

const rest = { endsAt: 90_000, totalSeconds: 90, setId: "a" };

describe("startsRest", () => {
  it("is true for the first pause and for the pause of another set", () => {
    expect(startsRest(null, rest)).toBe(true);
    expect(startsRest(rest, { ...rest, setId: "b" })).toBe(true);
  });

  it("is true for a pause started anew while the last one still counts on", () => {
    expect(startsRest(rest, { ...rest, endsAt: 200_000 })).toBe(true);
  });

  it("is false when the running pause changes or ends", () => {
    expect(startsRest(rest, { ...rest, endsAt: 105_000, totalSeconds: 105 })).toBe(false);
    expect(startsRest(rest, null)).toBe(false);
    expect(startsRest(null, null)).toBe(false);
  });
});

describe("restClock", () => {
  it("counts down in whole seconds", () => {
    expect(restClock(rest, 0)).toEqual({ left: 90, over: false, text: "1:30" });
    expect(restClock(rest, 89_500)).toEqual({ left: 0.5, over: false, text: "0:01" });
  });

  it("counts on after the end", () => {
    expect(restClock(rest, 90_000)).toEqual({ left: 0, over: true, text: "0:00" });
    expect(restClock(rest, 113_900)).toEqual({ left: 0, over: true, text: "+0:23" });
    expect(restClock(rest, 165_000).text).toBe("+1:15");
  });
});
