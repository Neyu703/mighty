import { useEffect, useState } from "react";
import { MEASUREMENTS, type SetField } from "../../data/measurements";
import { WEIGHT_STEPS } from "../../data/progression";
import { previousSets, sessionsOf } from "../../core/stats";
import type { Exercise, SetEntry, Settings, WeightUnit } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { editorSlice, uiSlice } from "../../store/slices";
import { filled, toggleSet } from "../actions";
import { fieldText, parseField } from "../setValues";
import { Icon } from "./Icon";

const stepOf = (field: SetField, exercise: Exercise, unit: WeightUnit, own: Settings["steps"]): number =>
  ({
    weight: own[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit],
    reps: 1,
    distance: 0.5,
    seconds: 15,
  })[field];

/** Number pad for set values: loadable steps, one "next" key that ends by ticking the set off. */
export function Keypad() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const active = useAppSelector((state) => state.ui.field);
  const unit = useAppSelector((state) => state.settings.unit);
  const steps = useAppSelector((state) => state.settings.steps);
  const nextAtEnd = useAppSelector((state) => state.settings.nextAtEnd);
  const entry = useAppSelector((state) =>
    active ? state.editor[active.target]?.exercises.find((item) => item.id === active.entryId) : undefined,
  );
  const exercise = useAppSelector((state) => (entry ? selectExerciseMap(state).get(entry.exerciseId) : undefined));
  const workouts = useAppSelector(selectWorkouts);
  // What has been typed since the field was opened; null means the shown value gets replaced
  const [draft, setDraft] = useState<string | null>(null);
  const position = entry?.sets.findIndex((item) => item.id === active?.setId) ?? -1;
  const set = entry?.sets[position];
  const open = active !== null && set !== undefined && exercise !== undefined;

  useEffect(() => setDraft(null), [active?.setId, active?.field]);

  const apply = (changes: Partial<SetEntry>) =>
    active && dispatch(editorSlice.actions.setChanged({ ...active, changes }));
  const close = () => dispatch(uiSlice.actions.uiChanged({ field: null }));

  const type = (key: string) => {
    if (!active) {
      return;
    }
    const current = draft ?? "";
    const comma = active.field === "weight" || active.field === "distance";
    if (key === "," && (!comma || current.includes(","))) {
      return;
    }
    const next = key === "delete" ? current.slice(0, -1) : (current + key).slice(0, 7);
    setDraft(next);
    apply({ [active.field]: parseField(next, active.field, unit) });
  };

  const last = () => previousSets(sessionsOf(workouts, exercise!.id)[0], entry!.sets)[position];

  const nudge = (direction: -1 | 1) => {
    const { field } = active!;
    const shown = set![field] !== null ? set! : { ...set!, [field]: last()?.[field] ?? 0 };
    const text = fieldText(shown, field, unit);
    const value = field === "seconds" ? (shown[field] ?? 0) : Number(text || 0);
    const next = Math.max(0, Math.round((value + direction * stepOf(field, exercise!, unit, steps)) * 100) / 100);
    setDraft(null);
    apply({ [field]: field === "seconds" ? next : parseField(String(next), field, unit) });
  };

  const forward = () => {
    const fields: SetField[] = MEASUREMENTS[exercise!.measurement].fields;
    // Leaving a field empty takes over last time's value
    apply(filled([active!.field], set!, last()));
    const following = fields[fields.indexOf(active!.field) + 1];
    if (following) {
      dispatch(uiSlice.actions.uiChanged({ field: { ...active!, field: following } }));
      return;
    }
    if (nextAtEnd === "tick" && active!.target === "workout" && !set!.done) {
      dispatch(toggleSet(active!.target, active!.entryId, active!.setId));
    }
    close();
  };

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    // Hardware keyboards type into the pad as well
    const onKey = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        type(event.key);
      } else if (event.key === "," || event.key === ".") {
        type(",");
      } else if (event.key === "Backspace") {
        type("delete");
      } else if (event.key === "Tab") {
        event.preventDefault();
        forward();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open) {
    return null;
  }
  const digit = (key: string) => (
    <button key={key} type="button" className="keypad__key" onClick={() => type(key)}>
      {key}
    </button>
  );
  return (
    <div className="keypad" role="group" aria-label={m.keypad.label}>
      {["1", "2", "3"].map(digit)}
      <button type="button" className="keypad__side" aria-label={m.keypad.hide} onClick={close}>
        <Icon name="down" />
      </button>
      {["4", "5", "6"].map(digit)}
      <div className="keypad__steps">
        <button
          type="button"
          aria-label={m.keypad.less(stepOf(active.field, exercise, unit, steps))}
          onClick={() => nudge(-1)}
        >
          −
        </button>
        <button
          type="button"
          aria-label={m.keypad.more(stepOf(active.field, exercise, unit, steps))}
          onClick={() => nudge(1)}
        >
          +
        </button>
      </div>
      {["7", "8", "9"].map(digit)}
      <button type="button" className="keypad__next" onClick={forward}>
        {m.keypad.next}
      </button>
      {digit(",")}
      {digit("0")}
      <button type="button" className="keypad__key" aria-label={m.keypad.erase} onClick={() => type("delete")}>
        <Icon name="erase" />
      </button>
    </div>
  );
}
