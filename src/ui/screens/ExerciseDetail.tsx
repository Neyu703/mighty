import { recordsOf, sessionsOf, type RecordKey } from "../../core/stats";
import { fromKg, formatClock } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { MuscleModel } from "../components/MuscleModel";
import { Sheet } from "../components/Sheet";
import { setSummary } from "../setValues";

const SHOWN_SESSIONS = 20;

export function ExerciseDetail({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercise = useAppSelector((state) => selectExerciseMap(state).get(exerciseId));
  const workouts = useAppSelector(selectWorkouts);
  if (!exercise) {
    return null;
  }
  const sessions = sessionsOf(workouts, exercise.id);
  const records = recordsOf(sessions, exercise.measurement);

  const recordText = (key: RecordKey, value: number): string => {
    if (key === "maxReps") {
      return String(value);
    }
    if (key === "longestTime") {
      return formatClock(value);
    }
    if (key === "maxDistance") {
      return `${format.number(value / 1000)} km`;
    }
    return `${format.number(fromKg(value, unit), 1)} ${unit}`;
  };

  return (
    <Sheet
      title={exercise.name}
      onClose={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: null }))}
      action={
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ form: { id: exercise.id, name: exercise.name } }))}
        >
          {m.common.edit}
        </button>
      }
    >
      {exercise.image && <img className="exercise__image" src={exercise.image} alt="" />}
      {exercise.primary.length + exercise.secondary.length > 0 ? (
        <section className="card">
          <MuscleModel usage={exercise} />
        </section>
      ) : (
        <p className="empty">{m.exercises.noMuscles}</p>
      )}
      {records.length > 0 && (
        <>
          <h3 className="listTitle">{m.exercises.records}</h3>
          <dl className="list">
            {records.map((record) => (
              <div key={record.key} className="row row--static">
                <dt className="row__text">
                  <span>{m.records[record.key]}</span>
                  <small>{format.day(record.startedAt)}</small>
                </dt>
                <dd className="row__value">{recordText(record.key, record.value)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h3 className="listTitle">{m.exercises.history}</h3>
      {sessions.length === 0 && <p className="empty">{m.exercises.noHistory}</p>}
      {sessions.slice(0, SHOWN_SESSIONS).map((session) => (
        <section key={session.workoutId} className="card">
          <h4 className="card__title">{format.day(session.startedAt)}</h4>
          <p className="hint">{session.workoutName}</p>
          <ol className="setLines">
            {session.sets.map((set) => (
              <li key={set.id}>
                {set.type !== "normal" && <span className="tag">{m.editor.typeMarks[set.type]}</span>}{" "}
                {setSummary(set, unit)}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </Sheet>
  );
}
