import { useEffect } from "react";
import { backOffWeights } from "../../core/backOff";
import { loadsOf } from "../../core/racks";
import type { Exercise, WorkoutExercise } from "../../core/types";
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
    const weights = backOffWeights({
      sets: entry.sets,
      assisted: exercise.measurement === "assisted",
      unit,
      ...loadsOf(exercise, unit, settings),
    });
    for (const [setId, weight] of weights) {
      dispatch(editorSlice.actions.backOffMoved({ target, entryId: entry.id, setId, weight }));
    }
  }, [target, entry, exercise, settings, unit, dispatch]);
}
