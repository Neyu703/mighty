import { describe, expect, it } from "vitest";
import { trendOf, type TrendMethod } from "../../src/core/trend";

const line = (days: number[]) => days.map((x) => ({ x, y: 2 * x + 1 }));
const series = (values: number[]) => values.map((y, x) => ({ x, y }));

describe.each<TrendMethod>(["theil-sen", "least-squares"])("trend (%s)", (method) => {
  it("finds an exact line, also with uneven spacing", () => {
    const trend = trendOf(line([0, 1, 5, 6, 20]), method)!;
    expect(trend.slope).toBeCloseTo(2);
    expect(trend.intercept).toBeCloseTo(1);
  });

  it("needs two different positions", () => {
    expect(trendOf([], method)).toBeNull();
    expect(trendOf(line([3]), method)).toBeNull();
    const sameDay = [
      { x: 3, y: 1 },
      { x: 3, y: 5 },
    ];
    expect(trendOf(sameDay, method)).toBeNull();
  });
});

describe("trend methods", () => {
  const outlier = [...line([0, 1, 2, 3, 4, 5, 6, 7, 8]), { x: 9, y: -40 }];

  it("lets Theil-Sen ignore a single bad session", () => {
    expect(trendOf(outlier, "theil-sen")!.slope).toBeCloseTo(2);
    expect(trendOf(outlier, "least-squares")!.slope).toBeLessThan(0.5);
  });

  it("averages noisy data with least squares", () => {
    expect(trendOf(series([1, 3, 2, 5, 4, 6]), "least-squares")!.slope).toBeCloseTo(0.8857, 4);
  });

  it("skips pairs on the same day", () => {
    const points = [
      { x: 0, y: 1 },
      { x: 0, y: 9 },
      { x: 1, y: 5 },
    ];
    expect(trendOf(points, "theil-sen")!.slope).toBeCloseTo(0);
  });
});
