import { monthReportOf } from "../../core/monthReport";
import type { Workout } from "../../core/types";
import { fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectExerciseMap, selectVolumeFactor } from "../../store/selectors";
import { Sheet } from "../components/Sheet";

interface MonthReportProps {
  month: number;
  workouts: Workout[];
  onClose: () => void;
}

/** A month in totals, records and what was trained most, each total against the month before. */
export function MonthReport({ month, workouts, onClose }: MonthReportProps) {
  const m = useMessages();
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const report = monthReportOf(
    workouts,
    month,
    (id) => exercises.get(id)?.measurement ?? "reps",
    (id) => exercises.get(id),
    bodyKgAt,
    factorOf,
  );
  const { before } = report;
  const hours = (seconds: number) => Math.round(seconds / 360) / 10;
  const load = (kg: number) => Math.round(fromKg(kg, unit));
  const tiles = [
    {
      label: m.insights.weekMetrics.workouts,
      value: format.number(report.workouts, 0),
      change: format.change(report.workouts - before.workouts, ""),
    },
    {
      label: m.insights.weekMetrics.seconds,
      value: `${format.number(hours(report.seconds), 1)} h`,
      change: format.change(hours(report.seconds) - hours(before.seconds), "h"),
    },
    {
      label: m.insights.weekMetrics.sets,
      value: format.number(report.sets, 0),
      change: format.change(report.sets - before.sets, ""),
    },
    {
      label: m.insights.weekMetrics.volume,
      value: `${format.number(load(report.volume), 0)} ${unit}`,
      change: format.change(load(report.volume) - load(before.volume), unit),
    },
    { label: m.year.records, value: format.number(report.records, 0), change: null },
  ];

  return (
    <Sheet title={format.month(month)} onClose={onClose}>
      <dl className="tiles">
        {tiles.map((tile) => (
          <div key={tile.label}>
            <dt>{tile.label}</dt>
            <dd>
              {tile.value}
              {tile.change !== null && <small>{tile.change}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <p className="hint">{m.month.compared}</p>
      <h3 className="listTitle">{m.year.top}</h3>
      <dl className="list">
        {report.exercises.map((item) => (
          <div key={item.exerciseId} className="row row--static">
            <dt className="row__text">{exercises.get(item.exerciseId)?.name ?? "?"}</dt>
            <dd className="row__value">{m.year.times(item.workouts)}</dd>
          </div>
        ))}
      </dl>
      {report.muscles.length > 0 && (
        <>
          <h3 className="listTitle">{m.month.muscles}</h3>
          <dl className="list">
            {report.muscles.map(({ muscle, sets }) => (
              <div key={muscle} className="row row--static">
                <dt className="row__text">{m.muscles[muscle]}</dt>
                <dd className="row__value">{format.number(sets, 1)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Sheet>
  );
}
