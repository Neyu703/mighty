import { PER_BODY, RECORD_UNITS } from "../../data/insights";
import { useState } from "react";
import { findExercises } from "../../core/findExercises";
import { bestLiftsOf, type ExerciseBest } from "../../core/insights";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectRecent, selectWeighedBy, selectWorkouts } from "../../store/selectors";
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
  const weighedBy = useAppSelector(selectWeighedBy);
  const [perBody, setPerBody] = useState(false);
  const [query, setQuery] = useState("");
  const all = bestLiftsOf(workouts, exercises);
  const favourites = useAppSelector((state) => state.settings.favouriteExercises);
  const recent = useAppSelector(selectRecent);
  const lifts = all.map(({ exercise }) => exercise);
  const found = query.trim()
    ? findExercises(lifts, query, favourites, recent).exercises.map((exercise) => all[lifts.indexOf(exercise)]!)
    : all;

  const isRelative = ({ exercise, record }: ExerciseBest) =>
    exercise.measurement === "weightReps" && PER_BODY.has(record.key);
  const shown = (best: ExerciseBest) => {
    const { exercise, record } = best;
    const about = [m.records[record.key], format.day(record.startedAt)];
    if (!perBody || !isRelative(best)) {
      return { about, value: write(record.value, RECORD_UNITS[record.key], exercise.id) };
    }
    const body = weighedBy(record.startedAt);
    return body === null
      ? { about: [...about, m.perBody.missing], value: "–" }
      : { about: [...about, write(body, "weight")], value: `${format.number(record.value / body, 2)} ×` };
  };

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
      {all.some(isRelative) && (
        <div className="chips">
          <button type="button" className="chip" aria-pressed={perBody} onClick={() => setPerBody(!perBody)}>
            {m.perBody.title}
          </button>
        </div>
      )}
      {perBody && <p className="hint">{m.perBody.hint}</p>}
      {found.length === 0 ? (
        <p className="empty">{m.exercises.noMatch}</p>
      ) : (
        <ul className="list">
          {found
            .map((best) => ({ exercise: best.exercise, ...shown(best) }))
            .map(({ exercise, about, value }) => (
              <li key={exercise.id}>
                <button
                  type="button"
                  className="row"
                  onClick={() =>
                    dispatch(uiSlice.actions.uiChanged({ exerciseId: exercise.id, exerciseTab: "records" }))
                  }
                >
                  <span className="row__text">
                    <span>{exercise.name}</span>
                    <small>{about.join(" · ")}</small>
                  </span>
                  <span className="row__value">{value}</span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </>
  );
}
