import { useState } from "react";
import { stuckLiftsOf } from "../../core/insights";
import { DAYS_PER_MONTH } from "../../data/insights";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { useValueText } from "../useValueText";

export function StuckLifts() {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExercises);
  const [now] = useState(Date.now);
  const stuck = stuckLiftsOf(workouts, exercises, now);

  return (
    <>
      <h2 className="listTitle">{m.insights.stuck}</h2>
      {stuck.length === 0 ? (
        <p className="hint">{m.insights.noneStuck}</p>
      ) : (
        <ul className="list">
          {stuck.map(({ exercise, perDay, bestAt }) => (
            <li key={exercise.id}>
              <button
                type="button"
                className="row"
                onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: exercise.id }))}
              >
                <span className="row__text">
                  <span>{exercise.name}</span>
                  <small>{m.insights.bestOn(format.day(bestAt))}</small>
                </span>
                <span className="row__value">
                  {m.insights.perMonth(
                    `${perDay < 0 ? "−" : "±"}${write(Math.abs(perDay) * DAYS_PER_MONTH, "weight", exercise.id)}`,
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
