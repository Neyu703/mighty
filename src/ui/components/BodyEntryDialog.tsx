import { useState } from "react";
import { bodyUnit, entriesOf, fromDateInput, isPlausible, shownValue, storedValue } from "../../core/body";
import { dayKey } from "../../core/calendar";
import { newId } from "../../core/ids";
import type { BodyEntry } from "../../core/types";
import { BODY_METRICS, type BodyKind } from "../../data/body";
import { useLanguage, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { bodySlice } from "../../store/slices";
import { NumberField } from "./NumberField";
import { Prompt } from "./Prompt";

interface BodyEntryDialogProps {
  kind: BodyKind;
  /** The entry to change; without one a new entry is written. */
  entry?: BodyEntry;
  onClose: () => void;
}

/** One value of the body with its day. A new one starts with the latest value, so small changes are quick. */
export function BodyEntryDialog({ kind, entry, onClose }: BodyEntryDialogProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const language = useLanguage();
  const unit = useAppSelector((state) => state.settings.unit);
  const lengthUnit = useAppSelector((state) => state.settings.lengthUnit);
  const units = { unit, lengthUnit };
  const all = useAppSelector((state) => state.body);
  const [draft] = useState(() => {
    const source = entry ?? entriesOf(Object.values(all), kind).at(-1);
    return {
      id: entry?.id ?? newId(),
      time: entry?.time ?? Date.now(),
      value: source ? shownValue(kind, source.value, units) : null,
      stored: source?.value,
    };
  });
  /** In the display unit. */
  const [typed, setTyped] = useState(draft.value);
  const [date, setDate] = useState(() => dayKey(draft.time));
  const [confirming, setConfirming] = useState(false);
  const time = fromDateInput(date, draft.time);
  const value = isPlausible(kind, typed) ? typed : null;

  const save = () => {
    // An untouched value is kept as stored: converting it there and back would round it
    const stored = value === draft.value ? draft.stored! : storedValue(kind, value!, units);
    dispatch(bodySlice.actions.saved([{ id: draft.id, kind, time: time!, value: stored }]));
    onClose();
  };
  const remove = () => {
    dispatch(bodySlice.actions.removed(draft.id));
    onClose();
  };

  return (
    <Prompt title={entry ? m.body.edit : m.body.add} onClose={onClose}>
      <NumberField
        stacked
        label={`${BODY_METRICS[kind].label[language]} (${bodyUnit(kind, units)})`}
        kind="decimal"
        value={typed}
        onChange={setTyped}
        live
      />
      <label className="field">
        <span>{m.body.date}</span>
        <input
          type="date"
          className="textInput"
          value={date}
          max={dayKey(Date.now())}
          onChange={(event) => setDate(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="button button--primary"
        disabled={value === null || time === null}
        onClick={save}
      >
        {m.common.save}
      </button>
      {entry && (
        <button
          type="button"
          className="button button--danger"
          onClick={() => (confirming ? remove() : setConfirming(true))}
        >
          {confirming ? m.body.confirmDelete : m.common.delete}
        </button>
      )}
      <button type="button" className="button" onClick={onClose}>
        {m.common.cancel}
      </button>
    </Prompt>
  );
}
