import { Rating } from "../../features/rating/Rating";
import { ShareImage } from "../../features/shareImage/ShareImage";
import { HEALTH_SHORTCUT, healthLink } from "../../core/appleHealth";
import { FeedbackCard } from "../../features/volume/FeedbackCard";
import { summaryOf } from "../../core/records";
import { CHARTS } from "../../data/insights";
import type { Measurement } from "../../data/measurements";
import { workoutVolume } from "../../core/stats";
import { formatClock, fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectBodyKgAt, selectVolumeFactor, selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { Sheet } from "../components/Sheet";
import { useRecordLabel } from "../useRecordLabel";
import { useValueText } from "../useValueText";

const summaryMetric = (measurement: Measurement) => CHARTS[measurement][0]!;

/** Shown once, right after finishing. */
export function WorkoutSummary({ workoutId }: { workoutId: string }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const label = useRecordLabel();
  const dispatch = useAppDispatch();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const workouts = useAppSelector(selectWorkouts);
  const workout = useAppSelector((state) => state.history[workoutId]);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const appleHealth = useAppSelector((state) => state.settings.appleHealth);
  if (!workout) {
    return null;
  }
  const measurementOf = (id: string) => exercises.get(id)?.measurement ?? "reps";
  const summary = summaryOf(workout, workouts, measurementOf, factorOf);
  const volume = workoutVolume(workout, measurementOf, bodyKgAt(workout.startedAt), factorOf);
  const sets = workout.exercises.flatMap((entry) => entry.sets).filter((set) => set.type !== "warmup").length;
  const records = summary.reduce((total, item) => total + item.records.length, 0);
  const close = () => dispatch(uiSlice.actions.uiChanged({ summaryId: null }));

  return (
    <Sheet title={m.summary.title} onClose={close} closeIcon="close" closeLabel={m.common.close}>
      <dl className="tiles">
        <div>
          <dt>{m.history.duration}</dt>
          <dd>{formatClock(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000)}</dd>
        </div>
        <div>
          <dt>{m.insights.weekMetrics.sets}</dt>
          <dd>{sets}</dd>
        </div>
        {volume > 0 && (
          <div>
            <dt>
              {m.history.volume} ({unit})
            </dt>
            <dd>{format.number(fromKg(volume, unit), 0)}</dd>
          </div>
        )}
      </dl>
      <h3 className="listTitle">{records > 0 ? m.summary.newRecords(records) : m.summary.noRecords}</h3>
      {summary.map((item) => (
        <section key={item.exerciseId} className="card">
          <button
            type="button"
            className="exercise__name"
            onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: item.exerciseId }))}
          >
            {exercises.get(item.exerciseId)?.name ?? "?"}
          </button>
          {item.firstTime && <p className="hint">{m.summary.firstTime}</p>}
          {item.change && (
            <p className={`summaryChange${item.change.better ? " summaryChange--better" : ""}`}>
              {m.insights.metrics[summaryMetric(measurementOf(item.exerciseId))]}{" "}
              {write(item.change.value, item.change.unit, item.exerciseId)}
              <small>
                {item.change.difference === 0
                  ? m.summary.same
                  : m.summary.against(
                      `${item.change.difference > 0 ? "+" : "−"}${write(Math.abs(item.change.difference), item.change.unit, item.exerciseId)}`,
                    )}
              </small>
            </p>
          )}
          {item.records.length > 0 && (
            <ul className="summaryRecords">
              {item.records.map((row) => (
                <li key={`${row.kind}${row.reps ?? ""}`}>
                  <span>{label(row)}</span>
                  <strong>{write(row.value, row.unit, item.exerciseId)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <Rating workout={workout} />
      <FeedbackCard workout={workout} />
      <ShareImage workout={workout} />
      {appleHealth && workout.endedAt !== null && (
        <>
          <a className="button" href={healthLink(workout.startedAt, workout.endedAt)}>
            {m.summary.toHealth}
          </a>
          <p className="hint">{m.summary.toHealthHint(HEALTH_SHORTCUT)}</p>
        </>
      )}
      <button type="button" className="button button--primary" onClick={close}>
        {m.common.done}
      </button>
    </Sheet>
  );
}
