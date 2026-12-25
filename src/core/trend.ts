/** Straight-line trends through chart points; knows nothing about what is plotted. */
export interface TrendLine {
  /** Change of y per unit of x. */
  slope: number;
  intercept: number;
}

export interface Coordinate {
  x: number;
  y: number;
}

/**
 * "theil-sen" takes the median of all pairwise slopes, so a single light session does not bend the line.
 * "least-squares" suits weekly counts, where many empty weeks would collapse the median slope to zero.
 */
export type TrendMethod = "theil-sen" | "least-squares";

function median(values: number[]): number {
  const sorted = [...values].sort((first, second) => first - second);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 0 ? (sorted[middle - 1]! + sorted[middle]!) / 2 : sorted[middle]!;
}

const mean = (values: number[]): number => values.reduce((total, value) => total + value, 0) / values.length;

function theilSen(points: Coordinate[]): TrendLine {
  const slopes = points.flatMap((first, index) =>
    points
      .slice(index + 1)
      .filter((second) => second.x !== first.x)
      .map((second) => (second.y - first.y) / (second.x - first.x)),
  );
  const slope = median(slopes);
  return { slope, intercept: median(points.map(({ x, y }) => y - slope * x)) };
}

function leastSquares(points: Coordinate[]): TrendLine {
  const meanX = mean(points.map(({ x }) => x));
  const meanY = mean(points.map(({ y }) => y));
  const spread = points.reduce((total, { x }) => total + (x - meanX) ** 2, 0);
  const slope = points.reduce((total, { x, y }) => total + (x - meanX) * (y - meanY), 0) / spread;
  return { slope, intercept: meanY - slope * meanX };
}

/** @returns null unless there are two points with different x */
export function trendOf(points: Coordinate[], method: TrendMethod): TrendLine | null {
  if (!points.some((point) => point.x !== points[0]!.x)) {
    return null;
  }
  return method === "theil-sen" ? theilSen(points) : leastSquares(points);
}
