import { repRecordsOf, seriesOf } from "../../core/insights";
import { recordsOf, type RecordKey, type Session } from "../../core/stats";
import { METRICS, REP_RECORDS } from "../../data/insights";
import type { Measurement } from "../../data/measurements";
import { useFormat, useMessages } from "../../i18n";
import { useValueText } from "../useValueText";

const RECORD_UNITS: Record<RecordKey, (typeof METRICS)[keyof typeof METRICS]["unit"]> = {
  maxWeight: "weight",
  best1RM: "weight",
  bestSetVolume: "weight",
  maxReps: "count",
  maxDistance: "distance",
  longestTime: "clock",
};

export function ExerciseRecords({ sessions, measurement }: { sessions: Session[]; measurement: Measurement }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const bestSession = seriesOf(sessions, "volume").reduce<{ time: number; value: number } | null>(
    (best, point) => (point.value > (best?.value ?? 0) ? point : best),
    null,
  );
  const rows = [
    ...recordsOf(sessions, measurement).map((record) => ({
      key: record.key,
      label: m.records[record.key],
      time: record.startedAt,
      text: write(record.value, RECORD_UNITS[record.key]),
    })),
    ...(bestSession && measurement === "weightReps"
      ? [
          {
            key: "bestSession",
            label: m.insights.bestSession,
            time: bestSession.time,
            text: write(bestSession.value, "weight"),
          },
        ]
      : []),
  ];
  const repRows = REP_RECORDS.includes(measurement) ? repRecordsOf(sessions) : [];

  const list = (items: typeof rows) => (
    <dl className="list">
      {items.map((row) => (
        <div key={row.key} className="row row--static">
          <dt className="row__text">
            <span>{row.label}</span>
            <small>{format.day(row.time)}</small>
          </dt>
          <dd className="row__value">{row.text}</dd>
        </div>
      ))}
    </dl>
  );

  if (rows.length === 0) {
    return <p className="empty">{m.insights.noRecords}</p>;
  }
  return (
    <>
      {list(rows)}
      {repRows.length > 0 && (
        <>
          <h3 className="listTitle">{m.insights.repRecords}</h3>
          {list(
            repRows.map((record) => ({
              key: String(record.reps),
              label: m.insights.reps(record.reps),
              time: record.startedAt,
              text: write(record.weight, "weight"),
            })),
          )}
        </>
      )}
    </>
  );
}
