import { secondsOf } from "../../core/insights";
import { workoutVolume } from "../../core/stats";
import type { Workout } from "../../core/types";
import { formatClock, fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectExerciseMap, selectVolumeFactor } from "../../store/selectors";

/** The exercises by id, and the summary line of a workout: day, duration, volume. */
export function useWorkoutStats() {
  const format = useFormat();
  const m = useMessages();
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
      const seconds = secondsOf(workout);
      return [
        format.day(workout.startedAt),
        seconds > 0 ? formatClock(seconds) : "",
        volume > 0 ? `${format.number(fromKg(volume, unit), 0)} ${unit}` : "",
        workout.aside ? m.aside.mark : "",
      ]
        .filter(Boolean)
        .join(" · ");
    },
  };
}
