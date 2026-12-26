import { useEffect, useRef, useState } from "react";
import { Wheel } from "@neyu703/react-lib";
import { formatClock } from "../number";
import { Prompt } from "./Prompt";

const QUICK_DURATIONS = [60, 90, 120, 180];
const HOUR = 3600;
const MINUTE = 60;
/** Frames without movement after which a wheel counts as stopped, about a tenth of a second. */
const STILL_FRAMES = 6;

/**
 * Resolves with the value the wheels come to rest on, in seconds. A wheel reports only some time
 * after it has stopped, so "Done" right after a turn has to read the wheels themselves.
 */
function settledOn(wheels: HTMLElement[]): Promise<number> {
  return new Promise((resolve) => {
    let last = "";
    let still = 0;
    const look = () => {
      const now = wheels.map((wheel) => wheel.scrollTop).join();
      still = now === last ? still + 1 : 0;
      last = now;
      if (still < STILL_FRAMES) {
        requestAnimationFrame(look);
        return;
      }
      // Hours, minutes, seconds in this order: each is sixty of the next
      resolve(
        wheels.reduce((total, wheel) => {
          const row = (wheel.firstElementChild as HTMLElement).offsetHeight;
          return total * MINUTE + (Math.round(wheel.scrollTop / row) % (Number(wheel.ariaValueMax) + 1));
        }, 0),
      );
    };
    look();
  });
}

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
  const set = useRef<HTMLDivElement>(null);
  /** Set while "Done" waits for the wheels, so that a second tap does not save twice. */
  const saving = useRef(false);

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
  const done = async () => {
    if (saving.current || !set.current) {
      return;
    }
    saving.current = true;
    const wheels = [...set.current.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
    const rest = await settledOn(wheels);
    saving.current = false;
    // Closed while waiting: nothing is saved. Wheels left at 0:00 keep "no value"
    if (set.current) {
      submit(rest === (picked ?? 0) ? picked : rest);
    }
  };
  return (
    <Prompt title={title} onClose={onClose}>
      <div className="time-wheels wheels">
        <span className="time-band" />
        {open && (
          <div key={turn} ref={set} className="wheels__set">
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
        <button type="button" className="button button--primary" onClick={done}>
          {labels.done}
        </button>
      </div>
    </Prompt>
  );
}
