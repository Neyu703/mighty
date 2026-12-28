import { useState } from "react";
import { isAwayWeek } from "../../core/away";
import { streakOf, weeksOf, type Streak } from "../../core/insights";
import { fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectVolumeFactor, selectExerciseMap, selectWorkouts } from "../../store/selectors";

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
  const goal = useAppSelector((state) => Number(state.settings.weeklyGoal));
  const factorOf = useAppSelector(selectVolumeFactor);
  const away = useAppSelector((state) => state.settings.away);
  const [now] = useState(Date.now);
  if (!shown || workouts.length === 0) {
    return null;
  }
  const [last, current] = weeksOf(
    workouts,
    (id) => exercises.get(id)?.measurement ?? "reps",
    2,
    now,
    bodyKgAt,
    factorOf,
  );
  const write = (key: (typeof METRICS)[number], value: number) =>
    key === "volume" ? `${format.number(fromKg(value, unit), 0)} ${unit}` : format.number(value, 0);

  return (
    <section className="weekSection" aria-label={m.weekGlance.title}>
      <h2 className="listTitle">{m.weekGlance.title}</h2>
      {goal > 0 && <WeekGoal goal={goal} {...streakOf(workouts, goal, now, (monday) => isAwayWeek(away, monday))} />}
      <dl className="card weekGlance">
        {METRICS.map((key) => (
          <div key={key}>
            <dt>{m.insights.weekMetrics[key]}</dt>
            <dd className="weekGlance__now">{write(key, current![key])}</dd>
            <dd className="hint">{m.weekGlance.lastWeek(write(key, last![key]).replaceAll(" ", "\u00a0"))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function WeekGoal({ goal, done, weeks }: Streak & { goal: number }) {
  const m = useMessages();
  return (
    <div className="card weekGoal">
      <p>
        <strong>{m.weekGlance.goal(done, goal)}</strong>
        <span className="hint">{weeks > 0 ? m.weekGlance.streak(weeks) : m.weekGlance.noStreak}</span>
      </p>
      <div className="weekGoal__bar" aria-hidden="true">
        {Array.from({ length: goal }, (_, index) => (
          <span key={index} className={index < done ? "weekGoal__done" : undefined} />
        ))}
      </div>
    </div>
  );
}
