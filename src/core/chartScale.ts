/** Axis maths shared by the charts; knows nothing about what is plotted. */
export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

const STEPS = [1, 2, 2.5, 5, 10];

/** Rounded axis range with at most `intervals` + 1 ticks that contains all values. */
export function niceScale(values: number[], { zero = false, intervals = 3 } = {}): Scale {
  let low = zero || values.length === 0 ? 0 : Math.min(...values);
  let high = values.length === 0 ? 1 : Math.max(...values, low);
  if (low === high) {
    const pad = Math.abs(low) * 0.1 || 1;
    low = zero ? 0 : Math.max(0, low - pad);
    high += pad;
  }
  const rough = (high - low) / intervals;
  let power = 10 ** Math.floor(Math.log10(rough));
  let index = STEPS.findIndex((step) => step * power >= rough);
  let step = STEPS[index]! * power;
  // Rounding the ends outwards can need one interval more than asked for
  while (Math.ceil(high / step) - Math.floor(low / step) > intervals) {
    index++;
    if (index === STEPS.length) {
      // 10 of this power was just tried, so go on with 2 of the next
      index = 1;
      power *= 10;
    }
    step = STEPS[index]! * power;
  }
  const first = Math.floor(low / step);
  const last = Math.ceil(high / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, at) => Number(((first + at) * step).toFixed(6)));
  return { min: ticks[0]!, max: ticks.at(-1)!, ticks };
}

/** Index of the position closest to `at`; the positions are ascending. */
export function nearestIndex(positions: number[], at: number): number {
  let best = 0;
  for (let index = 1; index < positions.length; index++) {
    if (Math.abs(positions[index]! - at) < Math.abs(positions[best]! - at)) {
      best = index;
    }
  }
  return best;
}
