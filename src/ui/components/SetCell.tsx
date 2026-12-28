import type { SetField } from "../../data/measurements";
import type { SetEntry, WeightUnit } from "../../core/types";
import { rangeText } from "../../core/targets";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { uiSlice, type Target } from "../../store/slices";
import { fieldText } from "../setValues";

interface SetCellProps {
  target: Target;
  entryId: string;
  set: SetEntry;
  /** Position of the set, counted from 0. */
  position: number;
  /** The same set last time. */
  last: SetEntry | null | undefined;
  field: SetField;
  label: string;
  unit: WeightUnit;
  /** The rep target of the exercise. */
  reps: [number, number] | null;
  /** A machine reading on its own line, which carries its label. */
  extra: boolean;
}

/** One value of a set; a tap opens the number pad on it. */
export function SetCell({ target, entryId, set, position, last, field, label, unit, reps, extra }: SetCellProps) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const editing = useAppSelector((state) => state.ui.field?.setId === set.id && state.ui.field.field === field);
  const value = fieldText(set, field, unit);
  // A back-off set has a weight as soon as the top set has one
  const part = set.type === "backoff" ? !value && set.share : target === "template" && set.percent;
  const share = field === "weight" && part ? `${part} %` : "";
  // A target stands in for an empty rep cell, before what was done last time
  const aim = share || (field === "reps" && reps ? rangeText(reps) : "");
  const before = !value && !aim && last ? fieldText(last, field, unit) : "";
  const shown = share || value || aim || before;
  // The name says what is written on the button: a logged value, a target or what was done last time
  const said = value
    ? `: ${format.decimals(shown)}`
    : before
      ? `, ${m.editor.previous} ${format.decimals(before)}`
      : shown && `, ${format.decimals(shown)}`;

  return (
    <button
      type="button"
      className={`cell${editing ? " cell--active" : ""}${value ? "" : " cell--empty"}`}
      // The value belongs to the name, or a screen reader never says what was logged
      aria-label={`${label}, ${m.editor.set} ${position + 1}${said}`}
      aria-pressed={editing}
      onClick={(event) => {
        dispatch(uiSlice.actions.uiChanged({ field: { target, entryId, setId: set.id, field } }));
        const button = event.currentTarget;
        // The pad covers the lower part of the screen
        setTimeout(() => button.scrollIntoView({ block: "nearest", behavior: "smooth" }), 50);
      }}
    >
      {extra && <small>{label}</small>}
      {format.decimals(shown)}
    </button>
  );
}
