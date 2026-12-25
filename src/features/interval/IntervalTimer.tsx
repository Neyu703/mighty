import { useEffect, useState } from "react";
import type { Exercise, SetEntry } from "../../core/types";
import { formatClock } from "../../core/units";
import { INTERVAL_PRESETS, MOST_ROUNDS, SHORTEST_WORK, type IntervalPlan } from "../../data/intervals";
import { useMessages } from "../../i18n";
import { signalEnd } from "../../platform/signal";
import { unlockSound } from "../../platform/sound";
import { useWakeLock } from "../../platform/wakeLock";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice } from "../../store/slices";
import { NumberField } from "../../ui/components/NumberDialog";
import { useNow } from "../../ui/components/RestBar";
import { Sheet } from "../../ui/components/Sheet";
import { intervalSets, phaseAt } from "./logic";

interface IntervalTimerProps {
  entryId: string;
  exercise: Exercise;
  sets: SetEntry[];
  onClose: () => void;
}

type Run = { startedAt: number; stoppedAt: number | null } | null;

/** EMOM, AMRAP, Tabata or an own plan of work and rest, with its rounds logged as sets afterwards. */
export function IntervalTimer({ entryId, exercise, sets, onClose }: IntervalTimerProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const [plan, setPlan] = useState<IntervalPlan>(INTERVAL_PRESETS.emom);
  const [run, setRun] = useState<Run>(null);
  const running = run !== null && run.stoppedAt === null;
  const now = useNow(running);
  const phase = run && phaseAt(plan, Math.max(0, ((run.stoppedAt ?? now) - run.startedAt) / 1000));
  const over = run !== null && (run.stoppedAt !== null || phase!.kind === "done");
  useWakeLock(running && !over);

  // Every change of phase signals, the start of the countdown excepted
  const change = running && phase!.kind !== "ready" ? `${phase!.kind} ${phase!.round}` : null;
  useEffect(() => {
    if (change) {
      signalEnd(settings);
    }
    // Only a new phase signals, not a changed setting
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [change]);

  const start = () => {
    unlockSound();
    setRun({ startedAt: Date.now(), stoppedAt: null });
  };
  const stop = () => setRun({ ...run!, stoppedAt: Date.now() });
  const log = () => {
    const added = intervalSets(sets, exercise.measurement, plan.work, phase!.completed, Date.now());
    dispatch(editorSlice.actions.setsAppended({ target: "workout", entryId, sets: added }));
    onClose();
  };
  const number = (key: keyof IntervalPlan, min: number, max: number) => (value: number | null) =>
    setPlan((current) => ({ ...current, [key]: Math.min(max, Math.max(min, Math.round(value ?? min))) }));

  return (
    <Sheet
      title={m.interval.title}
      subtitle={exercise.name}
      onClose={onClose}
      canClose={() => {
        // Leaving a running block stops it first, so its rounds are not lost by accident
        if (running && !over) {
          stop();
          return false;
        }
        return true;
      }}
    >
      {run === null ? (
        <>
          <div className="chips chips--center" role="radiogroup" aria-label={m.interval.presets}>
            {Object.entries(INTERVAL_PRESETS).map(([id, preset]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={preset.work === plan.work && preset.rest === plan.rest && preset.rounds === plan.rounds}
                className="chip"
                onClick={() => setPlan(preset)}
              >
                {id.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="list">
            <NumberField
              label={m.interval.work}
              kind="duration"
              value={plan.work}
              onChange={number("work", SHORTEST_WORK, 3600)}
            />
            <NumberField label={m.interval.rest} kind="duration" value={plan.rest} onChange={number("rest", 0, 3600)} />
            <NumberField
              label={m.interval.rounds}
              kind="integer"
              value={plan.rounds}
              onChange={number("rounds", 1, MOST_ROUNDS)}
            />
          </div>
          <button type="button" className="button button--primary button--large" onClick={start}>
            {m.interval.start}
          </button>
        </>
      ) : (
        <div className={`interval interval--${over ? "done" : phase!.kind}`}>
          <p className="interval__phase" role="status">
            {m.interval.phase[over ? "done" : phase!.kind]}
          </p>
          <p className="interval__time" role="timer">
            {over ? phase!.completed : formatClock(Math.ceil(phase!.left))}
          </p>
          <p className="interval__round">
            {over ? m.interval.completed(phase!.completed) : m.interval.round(phase!.round, plan.rounds)}
          </p>
          {over ? (
            <>
              {phase!.completed > 0 && (
                <button type="button" className="button button--primary button--large" onClick={log}>
                  {m.interval.log(phase!.completed)}
                </button>
              )}
              <button type="button" className="button" onClick={() => setRun(null)}>
                {m.interval.again}
              </button>
            </>
          ) : (
            <button type="button" className="button button--large" onClick={stop}>
              {m.timer.stop}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
