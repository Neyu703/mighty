import { RECORD_UNITS } from "../../data/insights";
import { useState } from "react";
import { fromDateInput } from "../../core/body";
import { dayKey } from "../../core/calendar";
import { firstReached, goalRecordOf, recordsOf, type Session } from "../../core/stats";
import { fromKg, toKg } from "../../core/units";
import type { Measurement } from "../../data/measurements";
import { useFormat, useMessages } from "../../i18n";
import { withGoal, type Goal } from "../../settings/insights";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { RankedBars } from "../charts/RankedBars";
import { NumberField } from "../components/NumberField";
import { useValueText } from "../useValueText";
import { selectUnitOf } from "../../store/selectors";

interface ExerciseGoalProps {
  exerciseId: string;
  sessions: Session[];
  measurement: Measurement;
}

export function ExerciseGoal({ exerciseId, sessions, measurement }: ExerciseGoalProps) {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const dispatch = useAppDispatch();
  const goals = useAppSelector((state) => state.settings.goals);
  const unit = useAppSelector(selectUnitOf)(exerciseId);
  const [now] = useState(Date.now);
  const goal = goals[exerciseId];
  const key = goalRecordOf(measurement);
  const kind = RECORD_UNITS[key];
  const best = recordsOf(sessions, measurement).find((record) => record.key === key)?.value ?? 0;
  const reachedAt = goal ? firstReached(sessions, key, goal.value) : null;
  const save = (next: Goal | null) =>
    dispatch(settingsSlice.actions.settingsChanged({ goals: withGoal(goals, exerciseId, next) }));
  // Stored in kilograms and metres, typed in the chosen weight unit and in kilometres
  const shown = (value: number) =>
    kind === "weight" ? fromKg(value, unit) : kind === "distance" ? value / 1000 : value;
  const stored = (value: number) =>
    kind === "weight" ? toKg(value, unit) : kind === "distance" ? value * 1000 : value;
  const label = `${m.goals.target}: ${m.records[key]}${kind === "weight" ? ` (${unit})` : kind === "distance" ? " (km)" : ""}`;

  const status = () => {
    if (!goal) {
      return "";
    }
    if (reachedAt !== null) {
      return m.goals.reached(format.day(reachedAt));
    }
    const left = write(goal.value - best, kind, exerciseId);
    if (goal.due === null) {
      return m.goals.left(left);
    }
    const overdue = dayKey(goal.due) < dayKey(now);
    return (overdue ? m.goals.overdue : m.goals.by)(left, format.day(goal.due));
  };

  return (
    <section className="card">
      <NumberField
        stacked
        label={label}
        kind={kind === "clock" ? "duration" : kind === "count" ? "integer" : "decimal"}
        // A time goal can be a long run
        hours
        value={goal ? shown(goal.value) : null}
        unset={m.goals.none}
        clearLabel={m.goals.remove}
        onChange={(value) => save(value === null ? null : { value: stored(value), due: goal?.due ?? null })}
      />
      {goal && (
        <>
          <label className="field">
            <span>{m.goals.due}</span>
            <input
              type="date"
              className="textInput"
              value={goal.due === null ? "" : dayKey(goal.due)}
              onChange={(event) => save({ ...goal, due: fromDateInput(event.target.value, now) })}
            />
          </label>
          <RankedBars
            items={[
              {
                key: exerciseId,
                label: m.goals.best,
                value: best,
                max: goal.value,
                text: `${write(best, kind, exerciseId)} / ${write(goal.value, kind, exerciseId)}`,
              },
            ]}
          />
          <p className="hint" role="status">
            {status()}
          </p>
        </>
      )}
    </section>
  );
}
