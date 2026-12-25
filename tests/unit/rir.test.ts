import { describe, expect, it } from "vitest";
import { effortMark, effortValue } from "../../src/core/effort";

describe("effort", () => {
  it("shows the stored RPE in the chosen scale", () => {
    expect([effortValue(8, "rpe"), effortValue(8, "rir"), effortValue(10, "rir")]).toEqual([8, 2, 0]);
    expect([effortMark(8.5, "rpe"), effortMark(8.5, "rir")]).toEqual(["@8.5", "1.5 RIR"]);
  });
});
