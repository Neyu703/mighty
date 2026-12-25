import { describe, expect, it } from "vitest";
import { dropWeight } from "../../src/core/suggest/load";
import type { Exercise } from "../../src/core/types";
import { toKg } from "../../src/core/units";
import { bench, set } from "./data";

const sets = (above: number | null, own: number | null = null, done = false) => [
  set({ id: "above", weight: above }),
  set({ id: "drop", weight: own, done }),
];
const input = { setId: "drop", percent: 80, exercise: bench, unit: "kg" as const };
const assisted: Exercise = { ...bench, equipment: "machine", measurement: "assisted" };
const loading = { bar: 20, plates: [20, 10, 5, 2.5, 1.25] };

describe("dropWeight", () => {
  it("takes the share of the set above, rounded down to the step", () => {
    expect(dropWeight({ ...input, sets: sets(100) })).toBe(80);
    expect(dropWeight({ ...input, sets: sets(72.5) })).toBe(57.5);
    expect(dropWeight({ ...input, sets: sets(100), steps: { barbell: 15 } })).toBe(75);
    expect(dropWeight({ ...input, sets: sets(toKg(100, "lb")), unit: "lb" })).toBe(toKg(80, "lb"));
  });

  it("replaces a weight that only repeats the set above and keeps a typed one", () => {
    expect(dropWeight({ ...input, sets: sets(100, 100) })).toBe(80);
    expect(dropWeight({ ...input, sets: sets(100, 90) })).toBeNull();
    expect(dropWeight({ ...input, sets: sets(100, 100, true) })).toBeNull();
  });

  it("leaves the set alone without a base", () => {
    expect(dropWeight({ ...input, sets: sets(null) })).toBeNull();
    expect(dropWeight({ ...input, sets: sets(100), percent: 0 })).toBeNull();
    expect(dropWeight({ ...input, sets: sets(100), setId: "above" })).toBeNull();
    expect(dropWeight({ ...input, sets: sets(100), setId: "gone" })).toBeNull();
    expect(dropWeight({ ...input, sets: sets(2) })).toBeNull();
  });

  it("only offers what the bar and plates can make", () => {
    expect(dropWeight({ ...input, sets: sets(100), loading })).toBe(80);
    expect(dropWeight({ ...input, sets: sets(22.5), loading })).toBe(20);
    expect(dropWeight({ ...input, sets: sets(20), loading })).toBeNull();
  });

  it("gives more help on assisted machines", () => {
    expect(dropWeight({ ...input, exercise: assisted, sets: sets(40) })).toBe(50);
    expect(dropWeight({ ...input, exercise: assisted, sets: sets(5), percent: 90 })).toBe(10);
  });
});
