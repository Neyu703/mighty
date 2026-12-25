import { compareWorkouts, previousWorkout } from "../../core/compare";
import type { Workout } from "../../core/types";
import { METRICS } from "../../data/insights";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { useValueText } from "../useValueText";

/** What moved since the last workout of the same name; nothing for the first one. */
export function WorkoutChanges({ workout }: { workout: Workout }) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const previous = previousWorkout(workouts, workout);
  if (!previous) {
    return null;
  }
  const rows = compareWorkouts(workout, previous, (id) => exercises.get(id)?.measurement ?? "reps");

  return (
    <section className="card">
      <h4 className="card__title">{m.history.changesSince(format.day(previous.startedAt))}</h4>
      <dl className="changes">
        {rows.map(({ exerciseId, changes }) => (
          <div key={exerciseId}>
            <dt>{exercises.get(exerciseId)?.name ?? "?"}</dt>
            {changes === null ? (
              <dd className="hint">{m.history.newExercise}</dd>
            ) : (
              changes.map(({ metric, delta, better }) => (
                <dd key={metric} className={better === null ? undefined : better ? "changes--up" : "changes--down"}>
                  <small>{m.insights.metrics[metric]}</small>
                  {delta === 0 ? "±" : delta > 0 ? "+" : "−"}
                  {write(Math.abs(delta), METRICS[metric].unit, exerciseId)}
                </dd>
              ))
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
