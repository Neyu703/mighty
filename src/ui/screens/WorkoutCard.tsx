import { bestSetOf } from "../../core/stats";
import { toTemplate } from "../../core/workout";
import type { SessionRating, Workout, WorkoutExercise } from "../../core/types";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectRecordCounts, selectUnitOf } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { setSummary } from "../setValues";
import { startWorkout } from "../startWorkout";
import { useWorkoutStats } from "./useWorkoutStats";

/** A longer workout names one exercise less than this and counts the rest. */
const LINES = 5;

const ratingLine = (rating: SessionRating, labels: { effort: string; energy: string }) =>
  [
    rating.effort === null ? "" : `${labels.effort} ${rating.effort}/5`,
    rating.energy === null ? "" : `${labels.energy} ${rating.energy}/5`,
    ...rating.tags,
  ]
    .filter(Boolean)
    .join(" · ");

export function WorkoutCard({ workout, notes = [] }: { workout: Workout; notes?: string[] }) {
  const dispatch = useAppDispatch();
  const format = useFormat();
  const m = useMessages();
  const { exercises, line } = useWorkoutStats();
  const unitOf = useAppSelector(selectUnitOf);
  const records = useAppSelector(selectRecordCounts).get(workout.id) ?? 0;
  const running = useAppSelector((state) => state.editor.workout !== null);
  const repeat = running ? m.history.openRunning : m.history.repeat;
  const listed = workout.exercises.length > LINES ? workout.exercises.slice(0, LINES - 1) : workout.exercises;
  const hidden = workout.exercises.length - listed.length;

  const best = (entry: WorkoutExercise): string => {
    const top = bestSetOf(entry.sets, exercises.get(entry.exerciseId)?.measurement ?? "reps");
    return top ? format.decimals(setSummary(top, unitOf(entry.exerciseId))) : "";
  };

  return (
    <div className="card historyCard">
      <div className="historyCard__head">
        {/* Its hit area covers the whole card; the repeat button lies above it */}
        <button
          type="button"
          className="card__title historyCard__open"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ historyId: workout.id }))}
        >
          {workout.name}
        </button>
        <button
          type="button"
          className="historyCard__repeat"
          aria-label={`${repeat}: ${workout.name}, ${format.day(workout.startedAt)}`}
          onClick={() => dispatch(startWorkout(m, toTemplate(workout)))}
        >
          {repeat}
        </button>
      </div>
      <span className="hint">{line(workout)}</span>
      {workout.rating && <span className="hint">{ratingLine(workout.rating, m.rating)}</span>}
      {notes.map((note) => (
        <span key={note} className="card__line notes">
          {note}
        </span>
      ))}
      {listed.map((entry) => (
        <span key={entry.id} className="card__line historyCard__exercise">
          <span>
            {entry.sets.length} × {exercises.get(entry.exerciseId)?.name ?? "?"}
          </span>
          <span className="historyCard__best">{best(entry)}</span>
        </span>
      ))}
      {hidden > 0 && <span className="hint">{m.history.moreExercises(hidden)}</span>}
      {records > 0 && <span className="historyCard__records">{m.summary.newRecords(records)}</span>}
    </div>
  );
}
