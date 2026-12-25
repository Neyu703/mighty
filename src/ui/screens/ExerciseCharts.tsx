import { useState } from "react";
import { movedWeight } from "../../core/body";
import { fitTrend, seriesOf, withinRange } from "../../core/insights";
import type { Session } from "../../core/stats";
import { CHART_RANGES, CHARTS, DAYS_PER_MONTH, METRICS, type ChartRange, type MetricKey } from "../../data/insights";
import type { Measurement } from "../../data/measurements";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt } from "../../store/selectors";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { useValueText } from "../useValueText";

export function ExerciseCharts({ sessions, measurement }: { sessions: Session[]; measurement: Measurement }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const [picked, setPicked] = useState<MetricKey | null>(null);
  const [range, setRange] = useState<ChartRange>("year");
  const [now] = useState(Date.now);
  const metrics = CHARTS[measurement];
  const metric = picked && metrics.includes(picked) ? picked : metrics[0]!;
  const points = withinRange(
    seriesOf(sessions, metric, (set, startedAt) => movedWeight(set.weight, measurement, bodyKgAt(startedAt))),
    range,
    now,
  );

  const showTrend = useAppSelector((state) => state.settings.trendLines);
  const trend = showTrend ? fitTrend(points, "theil-sen") : null;
  const change = (trend?.perDay ?? 0) * DAYS_PER_MONTH;

  return (
    <>
      <Choice
        label={m.insights.chart}
        options={metrics.map((key) => [key, m.insights.metrics[key]] as const)}
        value={metric}
        onPick={setPicked}
      />
      <section className="card">
        {points.length === 0 ? (
          <p className="empty">{m.insights.noPoints}</p>
        ) : (
          <TrendChart
            key={`${metric}-${range}`}
            kind="line"
            title={m.insights.metrics[metric]}
            data={points.map((point) => ({
              key: point.time,
              at: point.time,
              label: format.day(point.time),
              value: point.value,
            }))}
            format={(value) => write(value, METRICS[metric].unit)}
            trend={trend?.values}
          />
        )}
        {trend && (
          <p className="hint">
            {m.insights.trend(`${change < 0 ? "−" : "+"}${write(Math.abs(change), METRICS[metric].unit)}`)}
          </p>
        )}
      </section>
      <Choice
        look="segments"
        label={m.insights.range}
        options={(Object.keys(CHART_RANGES) as ChartRange[]).map((key) => [key, m.insights.ranges[key]] as const)}
        value={range}
        onPick={setRange}
      />
    </>
  );
}
