import { useState } from "react";
import { workoutVolume } from "../../core/stats";
import type { Workout } from "../../core/types";
import { toTemplate } from "../../core/workout";
import { formatClock, fromKg } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { historySlice, templatesSlice, uiSlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { Prompt } from "../components/Prompt";
import { Sheet } from "../components/Sheet";
import { setSummary } from "../setValues";
import { startWorkout } from "../startWorkout";
import { TrainingStats } from "./TrainingStats";

const PAGE = 30;

function useStats() {
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  return {
    exercises,
    unit,
    line(workout: Workout) {
      const volume = workoutVolume(workout, (id) => exercises.get(id)?.measurement ?? "reps");
      const seconds = ((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000;
      return [
        format.day(workout.startedAt),
        seconds > 0 ? formatClock(seconds) : "",
        volume > 0 ? `${format.number(fromKg(volume, unit), 0)} ${unit}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
    },
  };
}

export function History() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(selectWorkouts);
  const { exercises, line } = useStats();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<"log" | "stats">("log");
  const needle = query.trim().toLowerCase();
  const found = needle
    ? workouts.filter((workout) =>
        [workout.name, workout.notes, ...workout.exercises.map((entry) => exercises.get(entry.exerciseId)?.name ?? "")]
          .join("\n")
          .toLowerCase()
          .includes(needle),
      )
    : workouts;
  let month = "";

  return (
    <>
      <h1 className="pageTitle">{m.history.title}</h1>
      {workouts.length > 0 && (
        <Choice
          look="segments"
          label={m.insights.view}
          options={[
            ["log", m.insights.views.log],
            ["stats", m.insights.views.stats],
          ]}
          value={view}
          onPick={setView}
        />
      )}
      {view === "stats" && workouts.length > 0 ? (
        <TrainingStats />
      ) : (
        <>
          {workouts.length === 0 ? (
            <p className="empty">{m.history.empty}</p>
          ) : (
            <input
              type="search"
              className="textInput"
              aria-label={m.history.searchPlaceholder}
              placeholder={m.history.searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          {needle && found.length === 0 && <p className="empty">{m.history.noMatch}</p>}
          {found.slice(0, shown).map((workout) => {
            const current = format.month(workout.startedAt);
            const heading = current !== month;
            month = current;
            return (
              <div key={workout.id}>
                {heading && <h2 className="listTitle">{current}</h2>}
                <button
                  type="button"
                  className="card card--button"
                  onClick={() => dispatch(uiSlice.actions.uiChanged({ historyId: workout.id }))}
                >
                  <span className="card__title">{workout.name}</span>
                  <span className="hint">{line(workout)}</span>
                  {workout.exercises.map((entry) => (
                    <span key={entry.id} className="card__line">
                      {entry.sets.length} × {exercises.get(entry.exerciseId)?.name ?? "?"}
                    </span>
                  ))}
                </button>
              </div>
            );
          })}
          {found.length > shown && (
            <button type="button" className="button" onClick={() => setShown(shown + PAGE)}>
              {m.history.showMore}
            </button>
          )}
        </>
      )}
    </>
  );
}

export function WorkoutDetail({ workoutId }: { workoutId: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workout = useAppSelector((state) => state.history[workoutId]);
  const { exercises, unit, line } = useStats();
  const [removing, setRemoving] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!workout) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ historyId: null }));
  return (
    <Sheet title={workout.name} onClose={close}>
      <p className="hint">{line(workout)}</p>
      {workout.notes && <p className="notes">{workout.notes}</p>}
      {workout.exercises.map((entry) => (
        <section key={entry.id} className={`card${entry.supersetId ? " exercise--superset" : ""}`}>
          <button
            type="button"
            className="exercise__name"
            onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: entry.exerciseId }))}
          >
            {exercises.get(entry.exerciseId)?.name ?? "?"}
          </button>
          {entry.notes && <p className="notes">{entry.notes}</p>}
          <ol className="setLines">
            {entry.sets.map((set) => (
              <li key={set.id}>
                {set.type !== "normal" && <span className="tag">{m.editor.typeMarks[set.type]}</span>}{" "}
                {setSummary(set, unit)}
                {set.rpe !== null && ` @ ${set.rpe}`}
                {set.notes && <small> · {set.notes}</small>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <button
        type="button"
        className="button button--primary"
        onClick={() => dispatch(startWorkout(m, toTemplate(workout)))}
      >
        {m.history.repeat}
      </button>
      <button
        type="button"
        className="button"
        disabled={saved}
        onClick={() => {
          dispatch(templatesSlice.actions.saved([toTemplate(workout)]));
          setSaved(true);
        }}
      >
        {saved ? m.history.savedAsTemplate : m.history.saveAsTemplate}
      </button>
      <button type="button" className="button button--danger" onClick={() => setRemoving(true)}>
        {m.common.delete}
      </button>
      {removing && (
        <Prompt title={m.history.deleteTitle} body={m.history.deleteBody} onClose={() => setRemoving(false)}>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              dispatch(historySlice.actions.removed(workout.id));
              close();
            }}
          >
            {m.common.delete}
          </button>
          <button type="button" className="button" onClick={() => setRemoving(false)}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </Sheet>
  );
}
