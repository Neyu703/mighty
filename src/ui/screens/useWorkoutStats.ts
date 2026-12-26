import { workoutVolume } from "../../core/stats";
import type { Workout } from "../../core/types";
import { formatClock, fromKg } from "../../core/units";
import { useFormat } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectExerciseMap, selectVolumeFactor } from "../../store/selectors";

/** The exercises by id, and the summary line of a workout: day, duration, volume. */
export function useWorkoutStats() {
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  return {
    exercises,
    line(workout: Workout) {
      const volume = workoutVolume(
        workout,
        (id) => exercises.get(id)?.measurement ?? "reps",
        bodyKgAt(workout.startedAt),
        factorOf,
      );
      const seconds = ((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000;
      return [
        format.day(workout.startedAt),
        seconds > 0 ? formatClock(seconds) : "",
        volume > 0 ? `${format.number(fromKg(volume, unit), 0)} ${unit}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
    },
  };
}
