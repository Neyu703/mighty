import { sessionsOf } from "../../core/stats";
import { estimatedMax, withMax } from "../../core/trainingMax";
import { fromKg, toKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectUnitOf, selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { NumberField } from "../../ui/components/NumberDialog";

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/** The training max of one exercise, typed in or taken from the estimated one-rep max. */
export function TrainingMaxField({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const maxes = useAppSelector((state) => state.settings.trainingMaxes);
  const unit = useAppSelector(selectUnitOf)(exerciseId);
  const workouts = useAppSelector(selectWorkouts);
  const max = maxes[exerciseId];
  const estimate = estimatedMax(sessionsOf(workouts, exerciseId));
  const save = (kg: number | null) =>
    dispatch(settingsSlice.actions.settingsChanged({ trainingMaxes: withMax(maxes, exerciseId, kg) }));

  return (
    <>
      <NumberField
        stacked
        label={m.editor.trainingMax(unit)}
        kind="decimal"
        value={max === undefined ? null : oneDecimal(fromKg(max, unit))}
        unset={m.editor.trainingMaxUnset}
        clearLabel={m.editor.trainingMaxUnset}
        onChange={(value) => save(value === null ? null : toKg(value, unit))}
      />
      {estimate !== null && estimate !== max && (
        <button type="button" className="button" onClick={() => save(estimate)}>
          {m.editor.fromOneRepMax(format.decimals(`${oneDecimal(fromKg(estimate, unit))} ${unit}`))}
        </button>
      )}
    </>
  );
}
