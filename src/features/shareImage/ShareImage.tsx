import { useState } from "react";
import { summaryOf } from "../../core/records";
import { estimate1RM, workoutVolume } from "../../core/stats";
import type { SetEntry, Workout } from "../../core/types";
import { formatClock, fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { saveFile } from "../../platform/files";
import { useAppSelector } from "../../store";
import {
  selectBodyKgAt,
  selectExerciseMap,
  selectVolumeFactor,
  selectWorkouts,
  selectUnitOf,
} from "../../store/selectors";
import { drawCard } from "./drawCard";

/** More would make a picture nobody reads. */
const LINES = 12;

export function ShareImage({ workout }: { workout: Workout }) {
  const m = useMessages();
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const workouts = useAppSelector(selectWorkouts);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const unitOf = useAppSelector(selectUnitOf);
  const [failed, setFailed] = useState(false);

  const best = (exerciseId: string, sets: SetEntry[]): string => {
    const score = (set: SetEntry) => estimate1RM(set.weight ?? 0, set.reps ?? 0) || (set.reps ?? set.seconds ?? 0);
    const top = sets.reduce((first, second) => (score(second) > score(first) ? second : first), sets[0]!);
    if (top.weight !== null) {
      const own = unitOf(exerciseId);
      const weight = `${format.number(fromKg(top.weight, own))} ${own}`;
      return top.reps === null ? weight : `${weight} × ${top.reps}`;
    }
    if (top.reps !== null) {
      return `× ${top.reps}`;
    }
    return top.distance !== null ? `${format.number(top.distance / 1000)} km` : formatClock(top.seconds ?? 0);
  };

  const share = async () => {
    setFailed(false);
    const measurementOf = (id: string) => exercises.get(id)?.measurement ?? "reps";
    const volume = workoutVolume(workout, measurementOf, bodyKgAt(workout.startedAt), factorOf);
    const working = workout.exercises.flatMap((entry) => entry.sets).filter((set) => set.type !== "warmup");
    const records = summaryOf(workout, workouts, measurementOf, factorOf).reduce(
      (total, item) => total + item.records.length,
      0,
    );
    const lines = workout.exercises.map((entry) => ({
      name: `${entry.sets.length} × ${exercises.get(entry.exerciseId)?.name ?? "?"}`,
      detail: best(entry.exerciseId, entry.sets),
    }));
    try {
      const image = await drawCard({
        title: workout.name,
        subtitle: format.day(workout.startedAt),
        stats: [
          {
            label: m.history.duration,
            value: formatClock(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000),
          },
          { label: m.insights.weekMetrics.sets, value: String(working.length) },
          ...(volume > 0
            ? [{ label: m.history.volume, value: `${format.number(fromKg(volume, unit), 0)} ${unit}` }]
            : []),
        ],
        lines:
          lines.length > LINES
            ? [...lines.slice(0, LINES - 1), { name: m.shareImage.more(lines.length - LINES + 1), detail: "" }]
            : lines,
        footer: records > 0 ? m.summary.newRecords(records) : "",
      });
      await saveFile(`mighty-${new Date(workout.startedAt).toISOString().slice(0, 10)}.png`, image, "image/png");
    } catch {
      setFailed(true);
    }
  };

  return (
    <>
      <button type="button" className="button" onClick={() => void share()}>
        {m.shareImage.button}
      </button>
      {failed && (
        <p className="exercise__warning" role="alert">
          {m.shareImage.failed}
        </p>
      )}
    </>
  );
}
