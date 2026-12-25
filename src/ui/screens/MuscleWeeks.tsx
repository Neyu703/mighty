import { useState } from "react";
import { fitTrend, muscleWeeksOf } from "../../core/insights";
import { MUSCLE_WEEKS, WEEKLY_SET_TARGET } from "../../data/insights";
import type { Muscle } from "../../data/muscles";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { Sheet } from "../components/Sheet";

export function MuscleWeeks({ muscle, onClose }: { muscle: Muscle; onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const showTrend = useAppSelector((state) => state.settings.trendLines);
  const [count, setCount] = useState<(typeof MUSCLE_WEEKS)[number]>(MUSCLE_WEEKS[0]);
  const [now] = useState(Date.now);
  const weeks = muscleWeeksOf(workouts, (id) => exercises.get(id), muscle, count, now);

  return (
    <Sheet title={m.muscles[muscle]} onClose={onClose}>
      <Choice
        look="segments"
        label={m.insights.range}
        options={MUSCLE_WEEKS.map((value) => [String(value), m.insights.weeks(value)] as const)}
        value={String(count)}
        onPick={(value) => setCount(Number(value) as (typeof MUSCLE_WEEKS)[number])}
      />
      <section className="card">
        <TrendChart
          key={count}
          kind="bar"
          title={`${m.muscles[muscle]}, ${m.insights.perWeek}`}
          data={weeks.map((week) => ({ key: week.time, label: format.day(week.time), value: week.value }))}
          format={(value) => format.number(value, 1)}
          trend={showTrend ? fitTrend(weeks, "least-squares")?.values : undefined}
          target={WEEKLY_SET_TARGET}
        />
        <p className="hint">{m.insights.target(...WEEKLY_SET_TARGET)}</p>
        <p className="hint">{m.insights.muscleHint}</p>
      </section>
    </Sheet>
  );
}
