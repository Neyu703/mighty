import { RECORD_UNITS } from "../../data/insights";
import { useState } from "react";
import { findExercises } from "../../core/findExercises";
import { bestLiftsOf } from "../../core/insights";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectRecent, selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { useValueText } from "../useValueText";

/** The best of every trained exercise in one list. */
export function BestLifts() {
  const m = useMessages();
  const format = useFormat();
  const write = useValueText();
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExercises);
  const [query, setQuery] = useState("");
  const all = bestLiftsOf(workouts, exercises);
  const favourites = useAppSelector((state) => state.settings.favouriteExercises);
  const recent = useAppSelector(selectRecent);
  const lifts = all.map(({ exercise }) => exercise);
  const found = query.trim()
    ? findExercises(lifts, query, favourites, recent).exercises.map((exercise) => all[lifts.indexOf(exercise)]!)
    : all;

  if (all.length === 0) {
    return <p className="empty">{m.insights.noRecords}</p>;
  }
  return (
    <>
      <input
        type="search"
        className="textInput"
        aria-label={m.exercises.searchPlaceholder}
        placeholder={m.exercises.searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {found.length === 0 ? (
        <p className="empty">{m.exercises.noMatch}</p>
      ) : (
        <ul className="list">
          {found.map(({ exercise, record }) => (
            <li key={exercise.id}>
              <button
                type="button"
                className="row"
                onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: exercise.id, exerciseTab: "records" }))}
              >
                <span className="row__text">
                  <span>{exercise.name}</span>
                  <small>
                    {m.records[record.key]} · {format.day(record.startedAt)}
                  </small>
                </span>
                <span className="row__value">{write(record.value, RECORD_UNITS[record.key], exercise.id)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
