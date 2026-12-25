import { useState } from "react";
import { fromDateTimeInput, isPastTime, toDateTimeInput } from "../../core/workoutTime";
import { useMessages } from "../../i18n";
import { Prompt } from "./Prompt";

interface TimeDialogProps {
  title: string;
  confirm: string;
  startedAt: number;
  minutes: number;
  onConfirm: (startedAt: number, minutes: number) => void;
  onClose: () => void;
}

/** Asks when a workout started and how long it took; future times are refused. */
export function TimeDialog({ title, confirm, startedAt, minutes, onConfirm, onClose }: TimeDialogProps) {
  const m = useMessages();
  const [start, setStart] = useState(() => toDateTimeInput(startedAt));
  const [length, setLength] = useState(String(minutes));
  const time = fromDateTimeInput(start);
  const valid = isPastTime(time, Number(length), Date.now());
  return (
    <Prompt title={title} onClose={onClose}>
      <label className="timeField">
        <span>{m.workoutTime.start}</span>
        <input
          type="datetime-local"
          className="textInput"
          max={toDateTimeInput(Date.now())}
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
      </label>
      <label className="timeField">
        <span>{m.workoutTime.minutes}</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          className="textInput"
          value={length}
          onChange={(event) => setLength(event.target.value)}
        />
      </label>
      {!valid && (
        <p className="exercise__warning" role="alert">
          {m.workoutTime.invalid}
        </p>
      )}
      <button
        type="button"
        className="button button--primary"
        disabled={!valid}
        onClick={() => onConfirm(time, Number(length))}
      >
        {confirm}
      </button>
      <button type="button" className="button" onClick={onClose}>
        {m.common.cancel}
      </button>
    </Prompt>
  );
}
