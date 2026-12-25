import { recordRows, type RecordRow } from "../../core/records";
import type { Session } from "../../core/stats";
import type { Measurement } from "../../data/measurements";
import { useFormat, useMessages } from "../../i18n";
import { useRecordLabel } from "../useRecordLabel";
import { useValueText } from "../useValueText";

export function ExerciseRecords({ sessions, measurement }: { sessions: Session[]; measurement: Measurement }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const label = useRecordLabel();
  const rows = recordRows(sessions, measurement);
  const repRows = rows.filter((row) => row.kind === "reps");

  const list = (items: RecordRow[]) => (
    <dl className="list">
      {items.map((row) => (
        <div key={`${row.kind}${row.reps ?? ""}`} className="row row--static">
          <dt className="row__text">
            <span>{label(row)}</span>
            <small>{format.day(row.startedAt)}</small>
          </dt>
          <dd className="row__value">{write(row.value, row.unit)}</dd>
        </div>
      ))}
    </dl>
  );

  if (rows.length === 0) {
    return <p className="empty">{m.insights.noRecords}</p>;
  }
  return (
    <>
      {list(rows.filter((row) => row.kind !== "reps"))}
      {repRows.length > 0 && (
        <>
          <h3 className="listTitle">{m.insights.repRecords}</h3>
          {list(repRows)}
        </>
      )}
    </>
  );
}
