import { useEffect } from "react";
import { backOffWeights } from "../../core/backOff";
import { supplyFor } from "../../core/racks";
import type { Settings } from "../../core/settings";
import type { Exercise, WorkoutExercise } from "../../core/types";
import { inUnit } from "../../core/units";
import { WEIGHT_STEPS } from "../../data/progression";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectUnitOf } from "../../store/selectors";
import { editorSlice, type Target } from "../../store/slices";

/** Keeps the open back-off sets of an exercise at their share of the top set, however that one changes. */
export function useBackOff(target: Target, entry: WorkoutExercise, exercise: Exercise | undefined): void {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const unit = useAppSelector(selectUnitOf)(entry.exerciseId);
  useEffect(() => {
    if (!exercise) {
      return;
    }
    const steps: Settings["steps"] = inUnit(settings.steps, unit, settings.unit);
    const weights = backOffWeights({
      sets: entry.sets,
      assisted: exercise.measurement === "assisted",
      unit,
      step: steps[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit],
      loading: supplyFor(exercise, unit, settings),
    });
    for (const [setId, weight] of weights) {
      dispatch(editorSlice.actions.backOffMoved({ target, entryId: entry.id, setId, weight }));
    }
  }, [target, entry, exercise, settings, unit, dispatch]);
}
