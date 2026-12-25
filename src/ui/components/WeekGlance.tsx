import { useState } from "react";
import { weeksOf } from "../../core/insights";
import { fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectExerciseMap, selectWorkouts } from "../../store/selectors";

const METRICS = ["workouts", "sets", "volume"] as const;

/** This week next to the whole of last week, counted like the progress view. */
export function WeekGlance() {
  const m = useMessages();
  const format = useFormat();
  const shown = useAppSelector((state) => state.settings.weekGlance);
  const unit = useAppSelector((state) => state.settings.unit);
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const [now] = useState(Date.now);
  if (!shown || workouts.length === 0) {
    return null;
  }
  const [last, current] = weeksOf(workouts, (id) => exercises.get(id)?.measurement ?? "reps", 2, now, bodyKgAt);
  const write = (key: (typeof METRICS)[number], value: number) =>
    key === "volume" ? `${format.number(fromKg(value, unit), 0)} ${unit}` : format.number(value, 0);

  return (
    <section aria-label={m.weekGlance.title}>
      <h2 className="listTitle">{m.weekGlance.title}</h2>
      <dl className="card weekGlance">
        {METRICS.map((key) => (
          <div key={key}>
            <dt>{m.insights.weekMetrics[key]}</dt>
            <dd className="weekGlance__now">{write(key, current![key])}</dd>
            <dd className="hint">{m.weekGlance.lastWeek(write(key, last![key]))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
