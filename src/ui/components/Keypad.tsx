import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RPE_VALUES, type SetField } from "../../data/measurements";
import { effortValue } from "../../core/effort";
import { neighbour } from "../../core/plates";
import { supplyFor } from "../../core/racks";
import { WEIGHT_STEPS } from "../../data/progression";
import { previousSets, sessionsOf } from "../../core/stats";
import type { Exercise, SetEntry, Settings, WeightUnit } from "../../core/types";
import { PlateHint } from "../../features/plates/PlateHint";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkoutsFor, selectUnitOf, selectFieldsOf } from "../../store/selectors";
import { editorSlice, uiSlice } from "../../store/slices";
import { filled, toggleSet } from "../actions";
import { fieldLabel, fieldText, parseField } from "../setValues";
import { ERASE, KeyGrid } from "../../shared/ui/KeyGrid";
import { leavesAsPad } from "../../shared/ui/leave";
import { Icon } from "./Icon";
import { inUnit } from "../../core/units";

const stepOf = (field: SetField, exercise: Exercise, unit: WeightUnit, own: Settings["steps"]): number =>
  ({
    weight: own[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit],
    reps: 1,
    distance: 0.5,
    seconds: 15,
    level: 1,
    incline: 0.5,
    calories: 10,
  })[field];

/** Number pad for set values: loadable steps, one "next" key that ends by ticking the set off. */
export function Keypad() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const active = useAppSelector((state) => state.ui.field);
  const settings = useAppSelector((state) => state.settings);
  const { unit: appUnit, steps: ownSteps, nextAtEnd } = settings;
  const unitOf = useAppSelector(selectUnitOf);
  const entry = useAppSelector((state) =>
    active ? state.editor[active.target]?.exercises.find((item) => item.id === active.entryId) : undefined,
  );
  const exercise = useAppSelector((state) => (entry ? selectExerciseMap(state).get(entry.exerciseId) : undefined));
  const workouts = useAppSelector((state) => selectWorkoutsFor(state, active?.target ?? "workout"));
  const unit = unitOf(exercise?.id);
  const fieldsOf = useAppSelector(selectFieldsOf);
  const steps: Settings["steps"] = inUnit(ownSteps, unit, appUnit);
  // What has been typed since the field was opened; null means the shown value gets replaced
  const [draft, setDraft] = useState<string | null>(null);
  const scale = useAppSelector((state) => state.settings.effortScale);
  // The digits give way to the effort values while this is on
  const [rating, setRating] = useState(false);
  const position = entry?.sets.findIndex((item) => item.id === active?.setId) ?? -1;
  const set = entry?.sets[position];
  const open = active !== null && set !== undefined && exercise !== undefined;
  const described = useId();
  const pad = useRef<HTMLDivElement>(null);
  const cell = useRef<HTMLElement>(null);

  useEffect(() => {
    setDraft(null);
    setRating(false);
  }, [active?.setId, active?.field]);

  // The pad comes after the whole list, so a screen reader would not find it from the cell
  useEffect(() => {
    if (!open) {
      return;
    }
    cell.current = document.querySelector<HTMLElement>(".cell--active");
    if (!pad.current!.contains(document.activeElement)) {
      pad.current!.focus({ preventScroll: true });
    }
  }, [open, active?.setId, active?.field]);
  useEffect(
    () => () => {
      if (document.activeElement === document.body) {
        cell.current?.focus({ preventScroll: true });
      }
    },
    [],
  );
  const attach = useCallback((node: HTMLDivElement | null) => {
    pad.current = node;
    return leavesAsPad(node);
  }, []);

  const apply = (changes: Partial<SetEntry>) =>
    active && dispatch(editorSlice.actions.setChanged({ ...active, changes }));
  const close = () => dispatch(uiSlice.actions.uiChanged({ field: null }));

  const type = (key: string) => {
    if (!active) {
      return;
    }
    const current = draft ?? "";
    const comma = ["weight", "distance", "level", "incline"].includes(active.field);
    if (key === "," && (!comma || current.includes(","))) {
      return;
    }
    const next = key === ERASE ? current.slice(0, -1) : (current + key).slice(0, 7);
    setDraft(next);
    apply({ [active.field]: parseField(next, active.field, unit) });
  };

  const last = () => previousSets(sessionsOf(workouts, exercise!.id)[0], entry!.sets)[position];

  /** The value in the field, or last time's, in the unit it is shown in. */
  const current = (field: SetField): number => {
    const shown = set![field] !== null ? set! : { ...set!, [field]: last()?.[field] ?? 0 };
    return field === "seconds" ? (shown[field] ?? 0) : Number(fieldText(shown, field, unit) || 0);
  };

  /** How far one tap goes: to the next weight there is, otherwise a fixed step. 0 at the end of a list. */
  const reach = (direction: -1 | 1): number => {
    const { field } = active!;
    const supply = field === "weight" ? supplyFor(exercise!, unit, settings) : null;
    if (!supply || !("weights" in supply)) {
      return stepOf(field, exercise!, unit, steps);
    }
    const value = current(field);
    return Math.round(Math.abs((neighbour(value, supply, direction) ?? value) - value) * 100) / 100;
  };

  const nudge = (direction: -1 | 1) => {
    const { field } = active!;
    const next = Math.max(0, Math.round((current(field) + direction * reach(direction)) * 100) / 100);
    setDraft(null);
    apply({ [field]: field === "seconds" ? next : parseField(String(next), field, unit) });
  };

  const forward = () => {
    const fields = fieldsOf(exercise!.id, exercise!.measurement);
    // Leaving a field empty takes over last time's value
    apply(filled([active!.field], set!, last()));
    const following = fields[fields.indexOf(active!.field) + 1];
    if (following) {
      dispatch(uiSlice.actions.uiChanged({ field: { ...active!, field: following } }));
      return;
    }
    if (nextAtEnd === "tick" && active!.target !== "template" && !set!.done) {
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
        type(ERASE);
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
  const rates = active.field === "reps" && active.target !== "template";
  const effortKey = (
    <button
      type="button"
      className="keypad__key keypad__effort"
      aria-pressed={rating}
      onClick={() => setRating(!rating)}
    >
      {m.editor[scale]}
    </button>
  );
  return (
    <>
      <PlateHint />
      <div
        ref={attach}
        className="keypad"
        role="group"
        tabIndex={-1}
        aria-label={m.keypad.label}
        aria-describedby={described}
      >
        {/* Which value is being typed and what it reads now */}
        <p id={described} className="visuallyHidden" role="status">
          {`${fieldLabel(active.field, exercise.measurement, unit, m)}, ${m.editor.set} ${position + 1}: ${fieldText(set, active.field, unit) || "–"}`}
        </p>
        {rating ? (
          <>
            {RPE_VALUES.map((value) => (
              <button
                key={value}
                type="button"
                className="keypad__key keypad__value"
                aria-pressed={set.rpe === value}
                onClick={() => {
                  apply({ rpe: set.rpe === value ? null : value });
                  setRating(false);
                }}
              >
                {effortValue(value, scale)}
              </button>
            ))}
            {effortKey}
          </>
        ) : (
          <KeyGrid
            decimal={rates ? undefined : { sign: m.keypad.decimalSign, name: m.keypad.decimalName }}
            eraseLabel={m.keypad.erase}
            onKey={type}
            extra={rates ? effortKey : undefined}
          />
        )}
        <button type="button" className="keypad__side" aria-label={m.keypad.hide} title={m.keypad.hide} onClick={close}>
          <Icon name="down" />
        </button>
        <div className="keypad__steps">
          <button
            type="button"
            disabled={reach(-1) === 0}
            aria-label={m.keypad.less(reach(-1))}
            onClick={() => nudge(-1)}
          >
            −
          </button>
          <button type="button" disabled={reach(1) === 0} aria-label={m.keypad.more(reach(1))} onClick={() => nudge(1)}>
            +
          </button>
        </div>
        <button type="button" className="keypad__next" onClick={forward}>
          {m.keypad.next}
        </button>
      </div>
    </>
  );
}
