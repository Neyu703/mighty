import { doneSetCount, workoutVolume } from "../core/stats";
import type { Workout } from "../core/types";
import { fromKg } from "../core/units";
import { useFormat, useMessages } from "../i18n";
import { useAppSelector } from "../store";
import { selectBodyKgAt, selectExerciseMap, selectVolumeFactor } from "../store/selectors";

/** Sets and volume of the running workout as one short line; nothing before the first tick. */
export function useRunningTotals(workout: Workout | null): string | undefined {
  const m = useMessages();
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const sets = workout ? doneSetCount(workout) : 0;
  if (!workout || sets === 0) {
    return undefined;
  }
  const volume = workoutVolume(
    workout,
    (id) => exercises.get(id)?.measurement ?? "reps",
    bodyKgAt(workout.startedAt),
    factorOf,
  );
  const count = m.editor.setCount(sets);
  return volume > 0 ? `${count} · ${format.number(fromKg(volume, unit), 0)} ${unit}` : count;
}
