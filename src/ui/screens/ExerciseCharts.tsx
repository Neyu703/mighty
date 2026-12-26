import { useState } from "react";
import { movedWeight } from "../../core/body";
import { fitTrend, seriesOf, withinRange } from "../../core/insights";
import { goalRecordOf, type RecordKey, type Session } from "../../core/stats";
import { CHART_RANGES, CHARTS, DAYS_PER_MONTH, METRICS, type ChartRange, type MetricKey } from "../../data/insights";
import { toKg } from "../../core/units";
import type { Measurement } from "../../data/measurements";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectUnitOf, selectVolumeFactor } from "../../store/selectors";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { useValueText } from "../useValueText";

interface ExerciseChartsProps {
  exerciseId: string;
  sessions: Session[];
  measurement: Measurement;
}

/** The chart that shows the same thing a goal is about, so its line can be drawn there. */
const GOAL_CHARTS: Partial<Record<RecordKey, MetricKey>> = {
  maxWeight: "topWeight",
  maxReps: "bestReps",
  longestTime: "longestTime",
};

export function ExerciseCharts({ exerciseId, sessions, measurement }: ExerciseChartsProps) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const unit = useAppSelector(selectUnitOf)(exerciseId);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factor = useAppSelector(selectVolumeFactor)(exerciseId);
  const [picked, setPicked] = useState<MetricKey | null>(null);
  const [range, setRange] = useState<ChartRange>("year");
  const [now] = useState(Date.now);
  const series = (key: MetricKey) =>
    seriesOf(sessions, key, (set, startedAt) => {
      // Only totals count both hands; the weights themselves stay as logged
      const hands = METRICS[key].value === "setVolume" ? factor : 1;
      return movedWeight((set.weight ?? 0) * hands, measurement, bodyKgAt(startedAt));
    });
  // Effort charts only for exercises that have an RPE logged
  const effort: MetricKey[] = measurement === "weightReps" ? ["effort1RM", "averageRpe"] : ["averageRpe"];
  const metrics = [...CHARTS[measurement], ...(series("averageRpe").length > 0 ? effort : [])];
  const metric = picked && metrics.includes(picked) ? picked : metrics[0]!;
  const points = withinRange(series(metric), range, now);

  const goal = useAppSelector((state) => state.settings.goals[exerciseId]);
  const goalValue = GOAL_CHARTS[goalRecordOf(measurement)] === metric ? goal?.value : undefined;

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
            format={(value) => write(value, METRICS[metric].unit, exerciseId)}
            unitSize={METRICS[metric].unit === "weight" ? toKg(1, unit) : 1}
            trend={trend?.values}
            goal={goalValue}
          />
        )}
        {trend && (
          <p className="hint">
            {m.insights.trend(`${change < 0 ? "−" : "+"}${write(Math.abs(change), METRICS[metric].unit, exerciseId)}`)}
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
