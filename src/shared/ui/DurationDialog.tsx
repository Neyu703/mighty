import { useEffect, useState } from "react";
import { Wheel } from "@neyu703/react-lib";
import { formatClock } from "../number";
import { Prompt } from "./Prompt";

const QUICK_DURATIONS = [60, 90, 120, 180];
const HOUR = 3600;
const MINUTE = 60;

export interface DurationLabels {
  done: string;
  hours: string;
  minutes: string;
  seconds: string;
}

export interface DurationDialogProps {
  labels: DurationLabels;
  title: string;
  value: number | null;
  /** Label of the button that removes the value, e.g. "Default" or "Off". */
  clearLabel?: string;
  /** For values that can be longer than an hour. */
  hours?: boolean;
  onClose: () => void;
  onSubmit: (value: number | null) => void;
}

/** A duration picked on wheels, like a phone timer, with a few quick choices that move the wheels. */
export function DurationDialog(props: DurationDialogProps) {
  const { labels, title, value, clearLabel, hours, onClose, onSubmit } = props;
  const [picked, setPicked] = useState(value);
  /** The wheels read their position only when they mount, so a quick choice mounts new ones. */
  const [turn, setTurn] = useState(0);
  // A wheel can only be placed once the dialog is open, which is after the first render
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(true), []);

  const total = picked ?? 0;
  // Without an hour wheel the minutes reach 60, the longest rest and interval
  const withHours = hours === true || (value ?? 0) >= HOUR + MINUTE;
  const hour = withHours ? Math.floor(total / HOUR) : 0;
  const minute = Math.floor((total - hour * HOUR) / MINUTE);
  const second = total % MINUTE;
  // A wheel reports where it rests, also without having been moved: that must not turn "no value" into 0
  const pick = (next: number) => setPicked((current) => (next === (current ?? 0) ? current : next));
  const submit = (next: number | null) => {
    onSubmit(next);
    onClose();
  };
  return (
    <Prompt title={title} onClose={onClose}>
      <div className="time-wheels wheels">
        <span className="time-band" />
        {open && (
          <div key={turn} className="wheels__set">
            {withHours && (
              <Wheel
                count={24}
                value={hour}
                label={labels.hours}
                format={(next) => `${next} h`}
                onSelect={(next) => pick(next * HOUR + minute * MINUTE + second)}
              />
            )}
            <Wheel
              count={withHours ? 60 : 61}
              value={minute}
              label={labels.minutes}
              format={(next) => `${next} min`}
              onSelect={(next) => pick(hour * HOUR + next * MINUTE + second)}
            />
            <Wheel
              count={60}
              value={second}
              label={labels.seconds}
              format={(next) => `${next} s`}
              onSelect={(next) => pick(hour * HOUR + minute * MINUTE + next)}
            />
          </div>
        )}
      </div>
      <div className="chips chips--center">
        {QUICK_DURATIONS.map((seconds) => (
          <button
            key={seconds}
            type="button"
            className="chip"
            onClick={() => {
              setPicked(seconds);
              setTurn((current) => current + 1);
            }}
          >
            {formatClock(seconds)}
          </button>
        ))}
      </div>
      <div className={clearLabel ? "prompt__pair" : "prompt__actions"}>
        {clearLabel && (
          <button type="button" className="button" onClick={() => submit(null)}>
            {clearLabel}
          </button>
        )}
        <button type="button" className="button button--primary" onClick={() => submit(picked)}>
          {labels.done}
        </button>
      </div>
    </Prompt>
  );
}
