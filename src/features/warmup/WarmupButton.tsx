import { loadingFor } from "../../core/plates";
import { previousSets, sessionsOf } from "../../core/stats";
import type { Exercise, SetEntry } from "../../core/types";
import { fromKg } from "../../core/units";
import { warmupSets } from "../../core/warmup";
import { WEIGHT_STEPS } from "../../data/progression";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { editorSlice, type Target } from "../../store/slices";

interface WarmupButtonProps {
  target: Target;
  entryId: string;
  exercise: Exercise;
  sets: SetEntry[];
  onAdded: () => void;
}

/** One tap puts the ramp up to the first working set in front of it. */
export function WarmupButton({ target, entryId, exercise, sets, onAdded }: WarmupButtonProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const { unit, steps, bars, platesOff, warmupPercents, warmupReps, warmupOff } = useAppSelector(
    (state) => state.settings,
  );
  const workouts = useAppSelector(selectWorkouts);
  const position = sets.findIndex((set) => set.type === "normal" && !set.done);
  // Without an entered weight the one of last time counts
  const working =
    sets[position]?.weight ?? previousSets(sessionsOf(workouts, exercise.id)[0], sets)[position]?.weight ?? 0;
  if (exercise.measurement !== "weightReps" || sets.some((set) => set.type === "warmup" && set.done)) {
    return null;
  }
  const ramp = warmupSets({
    working,
    unit,
    step: steps[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit],
    loading: loadingFor(exercise.equipment, unit, bars, platesOff),
    percents: warmupPercents,
    reps: warmupReps,
    off: warmupOff,
  });
  if (ramp.length === 0) {
    return null;
  }
  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        dispatch(editorSlice.actions.warmupAdded({ target, entryId, ramp }));
        onAdded();
      }}
    >
      {m.editor.addWarmup(ramp.map((set) => fromKg(set.weight, unit)).join(" · "))}
    </button>
  );
}
