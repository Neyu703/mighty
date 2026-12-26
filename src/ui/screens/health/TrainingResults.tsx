import { useState } from "react";
import { heartRateZones, maxHeartRate, oneRepMax, predictTime } from "../../../core/health/training";
import { recordsOf, sessionsOf } from "../../../core/stats";
import { formatClock, fromKg, toKg } from "../../../core/units";
import { RACE_DISTANCES } from "../../../data/health";
import { useFormat, useMessages } from "../../../i18n";
import { useAppSelector } from "../../../store";
import { selectExercises, selectWorkouts } from "../../../store/selectors";
import { ChoiceField } from "../../components/ChoiceField";
import { NumberField } from "../../components/NumberDialog";
import { useFocusWhenFilled } from "../../components/useFocusWhenFilled";
import { Facts } from "./Facts";
import { MissingValues } from "./MissingValues";
import { ProfileRows } from "./ProfileRows";
import { useBody } from "./useBody";

export function TrainingResults() {
  const m = useMessages();
  const format = useFormat();
  const { body, weight, unit } = useBody();
  const resting = useAppSelector((state) => state.settings.restingHeartRate);
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExercises);
  const [lifted, setLifted] = useState<number | null>(null);
  const [reps, setReps] = useState<number | null>(null);
  const [km, setKm] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);

  const trained = new Set(workouts.flatMap((workout) => workout.exercises.map((entry) => entry.exerciseId)));
  const lifts = exercises.filter((exercise) => exercise.measurement === "weightReps" && trained.has(exercise.id));
  const takeBest = (id: string) => {
    const record = recordsOf(sessionsOf(workouts, id), "weightReps").find((item) => item.key === "best1RM");
    if (record) {
      setLifted(fromKg(record.value, unit));
      setReps(1);
    }
  };
  const max = oneRepMax(toKg(lifted ?? 0, unit), reps ?? 0);
  const maximum = maxHeartRate(body.age);
  const result = useFocusWhenFilled<HTMLHeadingElement>(maximum === null ? 1 : 0);
  const seconds = (minutes ?? 0) * 60;

  return (
    <>
      <h3 className="listTitle">{m.health.oneRepMax}</h3>
      <div className="list">
        {lifts.length > 0 && (
          <ChoiceField
            label={m.health.fromHistory}
            value=""
            options={[
              { value: "", label: m.health.pick },
              ...lifts.map((exercise) => ({ value: exercise.id, label: exercise.name })),
            ]}
            onChange={takeBest}
          />
        )}
        <NumberField label={`${m.health.lifted} (${unit})`} kind="decimal" value={lifted} onChange={setLifted} live />
        <NumberField label={m.health.reps} kind="integer" value={reps} onChange={setReps} live />
      </div>
      <Facts
        title={m.health.estimate}
        facts={(["epley", "brzycki", "lombardi"] as const).map((formula) => ({
          label: formula[0]!.toUpperCase() + formula.slice(1),
          value: max && weight(max[formula]),
        }))}
      />
      <h3 className="listTitle">{m.health.heart}</h3>
      <ProfileRows names={["restingHeartRate"]} />
      {maximum === null ? (
        <MissingValues needs={["birthYear"]} />
      ) : (
        <Facts
          titleRef={result}
          title={m.health.maximum(maximum)}
          facts={heartRateZones(maximum, resting).map(([from, to], index) => ({
            label: m.health.zone(index + 1),
            value: `${from} – ${to}`,
          }))}
        />
      )}
      <h3 className="listTitle">{m.health.running}</h3>
      <div className="list">
        <NumberField label={m.health.distance} kind="decimal" value={km} onChange={setKm} live />
        <NumberField label={m.health.minutes} kind="decimal" value={minutes} onChange={setMinutes} live />
      </div>
      <Facts
        title={m.health.forecast}
        facts={[
          {
            label: m.health.pace,
            value: km && seconds > 0 ? `${formatClock(seconds / km)} /km` : null,
          },
          ...RACE_DISTANCES.map((target) => {
            const time = predictTime(km ?? 0, seconds, target);
            return { label: `${format.number(target, 1)} km`, value: time === null ? null : formatClock(time) };
          }),
        ]}
      />
    </>
  );
}
