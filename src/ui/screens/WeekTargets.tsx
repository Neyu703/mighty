import { useState } from "react";
import { mondayOf, muscleSetsOf } from "../../core/insights";
import { MUSCLES, type Muscle } from "../../data/muscles";
import { useFormat, useMessages } from "../../i18n";
import { targetOf } from "../../settings/insights";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { RankedBars } from "../charts/RankedBars";

/** This week's sets of every muscle against its target, the ones furthest from it first. */
export function WeekTargets({ onPick }: { onPick: (muscle: Muscle) => void }) {
  const m = useMessages();
  const format = useFormat();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const targets = useAppSelector((state) => state.settings.setTargets);
  const [now] = useState(Date.now);
  const done = new Map(
    muscleSetsOf(workouts, (id) => exercises.get(id), mondayOf(now, 0)).map(({ muscle, sets }) => [muscle, sets]),
  );
  const items = MUSCLES.map((muscle) => {
    const [low, high] = targetOf(targets, muscle);
    const sets = done.get(muscle) ?? 0;
    const reached = sets >= low ? " ✓" : "";
    return {
      key: muscle,
      label: m.muscles[muscle],
      value: sets,
      max: low,
      text: `${m.insights.ofTarget(format.number(sets, 1), low, high)}${reached}`,
    };
  }).sort((first, second) => first.value / (first.max || 1) - second.value / (second.max || 1));

  return (
    <>
      <h2 className="listTitle">{m.insights.weekTargets}</h2>
      <section className="card">
        <RankedBars onPick={(key) => onPick(key as Muscle)} items={items} />
        <p className="hint">{m.insights.targetHint}</p>
      </section>
    </>
  );
}
