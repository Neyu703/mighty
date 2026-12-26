import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { nearestIndex, niceScale } from "../../core/chartScale";
import { useWidth } from "./useWidth";

export interface ChartDatum {
  key: number;
  /** Shown above the chart for the selected point, and on the axis ends. */
  label: string;
  value: number;
  /** Position along the x axis for lines; bars are spaced evenly. */
  at?: number;
}

interface TrendChartProps {
  data: ChartDatum[];
  kind: "line" | "bar";
  /** Accessible name. */
  title: string;
  format: (value: number) => string;
  /** Stored units in one shown unit, when `format` converts: the axis steps are round in the shown one. */
  unitSize?: number;
  /** Fitted value per point, drawn as a dashed line. */
  trend?: number[];
  /** Target range shaded behind the data. */
  target?: [number, number];
  /** A value to get to, drawn as a line across the chart. */
  goal?: number;
}

const HEIGHT = 180;
/** Generous width of one axis character at the tick font size. */
const CHAR_PX = 7;
const PAD = 8;
const MAX_BAR = 24;

/** A single series with tap or drag read-out. */
export function TrendChart({ data, kind, title, format, unitSize, trend, target, goal }: TrendChartProps) {
  const [measure, width] = useWidth();
  const [picked, setPicked] = useState<number | null>(null);
  const last = data.length - 1;
  const selected = picked !== null && picked <= last ? picked : last;
  const current = data[selected];
  const scale = niceScale(
    [...data.map((datum) => datum.value), ...(trend ?? []), ...(target ?? []), ...(goal === undefined ? [] : [goal])],
    {
      zero: kind === "bar",
      unitSize,
    },
  );
  const axis = Math.max(...scale.ticks.map((tick) => format(tick).length)) * CHAR_PX + PAD;
  const inner = Math.max(0, width - axis - PAD);
  const band = inner / Math.max(1, data.length);
  const from = data[0]?.at ?? 0;
  const span = (data[last]?.at ?? 0) - from;
  const xs = data.map((datum, index) => {
    if (kind === "bar") {
      return band * (index + 0.5);
    }
    return span > 0 ? PAD + (((datum.at ?? 0) - from) / span) * (inner - PAD * 2) : inner / 2;
  });
  const y = (value: number) => PAD + (1 - (value - scale.min) / (scale.max - scale.min)) * (HEIGHT - PAD * 2);
  const line = data.map((datum, index) => `${index ? "L" : "M"}${xs[index]!} ${y(datum.value)}`).join("");
  const bar = Math.min(MAX_BAR, Math.max(1, band - 2));

  const point = (event: PointerEvent<SVGSVGElement>) =>
    setPicked(nearestIndex(xs, event.clientX - event.currentTarget.getBoundingClientRect().left));
  const step = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      setPicked(Math.min(last, Math.max(0, selected + by)));
    }
  };

  if (!current) {
    return null;
  }
  return (
    <figure className="chart" ref={measure}>
      <figcaption className="chart__readout" aria-live="polite">
        <strong>{format(current.value)}</strong>
        <span>{current.label}</span>
      </figcaption>
      {width > 0 && (
        <svg
          className="chart__plot"
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={title}
          tabIndex={0}
          onPointerDown={point}
          onPointerMove={(event) => (event.pointerType === "mouse" || event.buttons > 0) && point(event)}
          onKeyDown={step}
        >
          {target && (
            <rect className="chart__band" x={0} width={inner} y={y(target[1])} height={y(target[0]) - y(target[1])} />
          )}
          {scale.ticks.map((tick) => (
            <g key={tick} className="chart__tick">
              <line x1={0} x2={inner} y1={y(tick)} y2={y(tick)} />
              <text x={width} y={y(tick)} dy="0.32em">
                {format(tick)}
              </text>
            </g>
          ))}
          {goal !== undefined && <line className="chart__goal" x1={0} x2={inner} y1={y(goal)} y2={y(goal)} />}
          {kind === "line" ? (
            <>
              <line className="chart__cursor" x1={xs[selected]} x2={xs[selected]} y1={PAD} y2={HEIGHT - PAD} />
              <path key={`${data.length}-${title}`} className="chart__line" d={line} pathLength={1} />
              {data.length <= 40 &&
                data.map((datum, index) => (
                  <circle key={datum.key} className="chart__dot" cx={xs[index]} cy={y(datum.value)} r={3} />
                ))}
              <circle className="chart__marker" cx={xs[selected]} cy={y(current.value)} r={5} />
            </>
          ) : (
            data.map((datum, index) => {
              const top = y(datum.value);
              const height = y(0) - top;
              const radius = Math.min(4, bar / 2, height);
              const left = xs[index]! - bar / 2;
              return (
                <path
                  key={datum.key}
                  className={`chart__bar${index === selected ? " chart__bar--selected" : ""}`}
                  d={`M${left} ${y(0)}v${radius - height}q0 ${-radius} ${radius} ${-radius}h${bar - radius * 2}q${radius} 0 ${radius} ${radius}v${height - radius}z`}
                />
              );
            })
          )}
          {trend && (
            <path
              className="chart__trend"
              d={trend.map((value, index) => `${index ? "L" : "M"}${xs[index]!} ${y(value)}`).join("")}
            />
          )}
        </svg>
      )}
      <div className="chart__ends" style={{ paddingRight: axis + PAD }} aria-hidden="true">
        <span>{data[0]!.label}</span>
        {last > 0 && <span>{data[last]!.label}</span>}
      </div>
    </figure>
  );
}
