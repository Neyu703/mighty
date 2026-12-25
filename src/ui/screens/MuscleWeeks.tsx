import { useState } from "react";
import { fitTrend, muscleWeeksOf } from "../../core/insights";
import { MUSCLE_WEEKS } from "../../data/insights";
import type { Muscle } from "../../data/muscles";
import { useFormat, useMessages } from "../../i18n";
import { targetOf, withTarget } from "../../settings/insights";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { NumberField } from "../components/NumberDialog";
import { Sheet } from "../components/Sheet";

export function MuscleWeeks({ muscle, onClose }: { muscle: Muscle; onClose: () => void }) {
  const m = useMessages();
  const format = useFormat();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const showTrend = useAppSelector((state) => state.settings.trendLines);
  const [count, setCount] = useState<(typeof MUSCLE_WEEKS)[number]>(MUSCLE_WEEKS[0]);
  const [now] = useState(Date.now);
  const dispatch = useAppDispatch();
  const targets = useAppSelector((state) => state.settings.setTargets);
  const target = targetOf(targets, muscle);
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
          trend={showTrend ? fitTrend(weeks.slice(0, -1), "least-squares")?.values : undefined}
          target={target}
        />
        <p className="hint">{m.insights.target(...target)}</p>
        <p className="hint">{m.insights.muscleHint}</p>
      </section>
      <div className="list">
        {([0, 1] as const).map((end) => (
          <NumberField
            key={end}
            label={end === 0 ? m.insights.targetFrom : m.insights.targetTo}
            kind="integer"
            value={target[end]}
            clearLabel={m.insights.targetDefault}
            onChange={(sets) =>
              dispatch(settingsSlice.actions.settingsChanged({ setTargets: withTarget(targets, muscle, end, sets) }))
            }
          />
        ))}
      </div>
    </Sheet>
  );
}
