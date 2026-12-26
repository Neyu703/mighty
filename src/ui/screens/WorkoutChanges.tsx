import { compareWorkouts, headlineOf, previousWorkout, type MetricChange } from "../../core/compare";
import type { Workout } from "../../core/types";
import { METRICS } from "../../data/insights";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { useValueText } from "../useValueText";

/** A workout against the last one of the same name; null for the first one. */
export function useComparison(workout: Workout | undefined) {
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const previous = workout && previousWorkout(workouts, workout);
  if (!workout || !previous) {
    return null;
  }
  return {
    since: previous.startedAt,
    rows: compareWorkouts(workout, previous, (id) => exercises.get(id)?.measurement ?? "reps"),
  };
}

type Compared = ReturnType<typeof useComparison>;

/** The written forms of one change, shared by the note and the table. */
function useChangeText() {
  const m = useMessages();
  const write = useValueText();
  return ({ metric, before, value, delta, better }: MetricChange, exerciseId: string) => {
    const text = (amount: number) => write(amount, METRICS[metric].unit, exerciseId);
    const label = m.insights.metrics[metric];
    const difference = text(Math.abs(delta));
    return {
      label,
      before: text(before),
      now: text(value),
      short: `${delta > 0 ? "↑ +" : "↓ −"}${difference}`,
      tone: better ? "up" : "down",
      sentence: m.history.changeSentence(label, text(before), text(value), difference, delta > 0, better === true),
    };
  };
}

/** The one change next to an exercise name. */
export function ChangeNote({ comparison, exerciseId }: { comparison: Compared; exerciseId: string }) {
  const m = useMessages();
  const describe = useChangeText();
  const row = comparison?.rows.find((item) => item.exerciseId === exerciseId);
  if (!row) {
    return null;
  }
  if (row.changes === null) {
    return <p className="changeNote">{m.history.newExercise}</p>;
  }
  const change = headlineOf(row.changes);
  if (!change) {
    return row.changes.length > 0 ? <p className="changeNote">{m.history.sameAsLast}</p> : null;
  }
  const text = describe(change, exerciseId);
  return (
    <p className="changeNote">
      <span aria-hidden="true">
        <strong className={`changeNote--${text.tone}`}>{text.short}</strong>
        <small>{text.label}</small>
      </span>
      <span className="visuallyHidden">{text.sentence}</span>
    </p>
  );
}

/** Every number that moved, folded away until it is wanted. */
export function Comparison({ comparison }: { comparison: Compared }) {
  const m = useMessages();
  const format = useFormat();
  const describe = useChangeText();
  const exercises = useAppSelector(selectExerciseMap);
  if (!comparison) {
    return null;
  }
  const moved = comparison.rows.flatMap(({ exerciseId, changes }) => {
    const rows = changes?.filter((change) => change.better !== null) ?? [];
    return rows.length > 0 ? [{ exerciseId, rows }] : [];
  });

  return (
    <details className="card foldCard compare">
      <summary>
        {m.history.comparedWith(format.day(comparison.since))}
        <Icon name="chevron" />
      </summary>
      {moved.length === 0 ? (
        <p className="hint">{m.history.sameAsLast}</p>
      ) : (
        <div className="compare__table">
          <div className="compare__row compare__row--head" aria-hidden="true">
            <span />
            <span>{m.history.before}</span>
            <span>{m.history.now}</span>
            <span>{m.history.change}</span>
          </div>
          {moved.map(({ exerciseId, rows }) => (
            <section key={exerciseId} className="compare__group">
              <h4>{exercises.get(exerciseId)?.name ?? "?"}</h4>
              <ul className="compare__group">
                {rows.map((change) => {
                  const text = describe(change, exerciseId);
                  return (
                    <li key={change.metric} className="compare__row">
                      <span aria-hidden="true">{text.label}</span>
                      <span aria-hidden="true">{text.before}</span>
                      <span aria-hidden="true">{text.now}</span>
                      <span aria-hidden="true" className={`changeNote--${text.tone}`}>
                        {text.short}
                      </span>
                      <span className="visuallyHidden">{text.sentence}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </details>
  );
}
