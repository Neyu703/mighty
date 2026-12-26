import { useState } from "react";
import type { RestorePoint } from "../../core/restorePoints";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { uiSlice } from "../../store/slices";
import { rollBack } from "../restorePoints";
import { Prompt } from "./Prompt";

/** The snapshots the app took itself, each of which can be put back. */
export function RestorePoints() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const points = useAppSelector((state) => state.restorePoints);
  const [chosen, setChosen] = useState<RestorePoint | null>(null);
  const [busy, setBusy] = useState(false);
  if (points.length === 0) {
    return null;
  }
  const moment = (time: number) => `${format.day(time)}, ${format.clockTime(time)}`;
  return (
    <>
      <h2 className="listTitle">{m.restorePoints.title}</h2>
      <div className="list">
        {points.map((point) => (
          <button key={point.id} type="button" className="row row--action" onClick={() => setChosen(point)}>
            <span className="row__text">
              <span>{m.restorePoints.reasons[point.reason]}</span>
              <small>
                {moment(point.time)} · {m.restorePoints.workouts(point.data.workouts.length)}
              </small>
            </span>
          </button>
        ))}
      </div>
      {chosen && (
        <Prompt
          title={m.restorePoints.confirmTitle}
          body={m.restorePoints.confirmBody(moment(chosen.time))}
          onClose={() => !busy && setChosen(null)}
        >
          <button
            type="button"
            className="button button--danger"
            disabled={busy}
            aria-busy={busy}
            onClick={async () => {
              setBusy(true);
              const failed = await dispatch(rollBack(chosen, m));
              setBusy(false);
              setChosen(null);
              if (failed) {
                dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text: failed } }));
              }
            }}
          >
            {busy ? m.restorePoints.restoring : m.restorePoints.confirm}
          </button>
          <button type="button" className="button" disabled={busy} onClick={() => setChosen(null)}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}
