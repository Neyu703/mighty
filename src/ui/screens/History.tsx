import { useState, Fragment } from "react";
import { monthStart, workoutsByDay } from "../../core/calendar";

import { searchWorkouts } from "../../core/search";
import type { SessionRating, Workout } from "../../core/types";
import { Calendar } from "../../features/calendar/Calendar";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { BestLifts } from "./BestLifts";
import { Body } from "./Body";
import { TrainingStats } from "./TrainingStats";
import { useWorkoutStats } from "./useWorkoutStats";

const PAGE = 30;

const ratingLine = (rating: SessionRating, labels: { effort: string; energy: string }) =>
  [
    rating.effort === null ? "" : `${labels.effort} ${rating.effort}/5`,
    rating.energy === null ? "" : `${labels.energy} ${rating.energy}/5`,
    ...rating.tags,
  ]
    .filter(Boolean)
    .join(" · ");

function WorkoutCard({ workout, notes = [] }: { workout: Workout; notes?: string[] }) {
  const dispatch = useAppDispatch();
  const { exercises, line } = useWorkoutStats();
  const m = useMessages();
  return (
    <button
      type="button"
      className="card card--button"
      onClick={() => dispatch(uiSlice.actions.uiChanged({ historyId: workout.id }))}
    >
      <span className="card__title">{workout.name}</span>
      <span className="hint">{line(workout)}</span>
      {workout.rating && <span className="hint">{ratingLine(workout.rating, m.rating)}</span>}
      {notes.map((note) => (
        <span key={note} className="card__line notes">
          {note}
        </span>
      ))}
      {workout.exercises.map((entry) => (
        <span key={entry.id} className="card__line">
          {entry.sets.length} × {exercises.get(entry.exerciseId)?.name ?? "?"}
        </span>
      ))}
    </button>
  );
}

function CalendarView({ workouts }: { workouts: Workout[] }) {
  const m = useMessages();
  const [now] = useState(Date.now);
  const [month, setMonth] = useState(() => monthStart(now));
  const [selected, setSelected] = useState<number | null>(null);
  const days = workoutsByDay(workouts);
  const trained = new Map([...days].map(([day, list]) => [day, list.length]));
  const picked = selected === null ? [] : (days.get(selected) ?? []);
  const empty = ![...days.keys()].some((day) => monthStart(day) === month);

  return (
    <>
      <Calendar
        month={month}
        trained={trained}
        selected={selected}
        first={monthStart(workouts.at(-1)!.startedAt)}
        now={now}
        onMonth={(next) => {
          setMonth(next);
          setSelected(null);
        }}
        onSelect={setSelected}
      />
      {picked.map((workout) => (
        <WorkoutCard key={workout.id} workout={workout} />
      ))}
      {picked.length === 0 && <p className="empty">{empty ? m.calendar.none : m.calendar.pick}</p>}
    </>
  );
}

export function History() {
  const m = useMessages();
  const format = useFormat();
  const workouts = useAppSelector(selectWorkouts);
  const { exercises } = useWorkoutStats();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<"log" | "calendar" | "stats" | "records" | "body">("log");
  const needle = query.trim();
  const found = searchWorkouts(workouts, query, (id) => {
    // Either language finds it
    const exercise = exercises.get(id);
    return `${exercise?.name ?? ""} ${exercise?.englishName ?? exercise?.germanName ?? ""}`;
  });
  let month = "";

  return (
    <>
      <h1 className="pageTitle">{m.history.title}</h1>
      <Choice
        look="segments"
        label={m.insights.view}
        options={[
          ["log", m.insights.views.log],
          ["calendar", m.insights.views.calendar],
          ["stats", m.insights.views.stats],
          ["records", m.insights.views.records],
          ["body", m.insights.views.body],
        ]}
        value={view}
        onPick={setView}
      />
      {view === "body" ? (
        <Body />
      ) : view === "stats" && workouts.length > 0 ? (
        <TrainingStats />
      ) : view === "calendar" && workouts.length > 0 ? (
        <CalendarView workouts={workouts} />
      ) : view === "records" && workouts.length > 0 ? (
        <BestLifts />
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
          <div className="wide">
            {found.slice(0, shown).map(({ workout, notes }) => {
              const current = format.month(workout.startedAt);
              const heading = current !== month;
              month = current;
              return (
                <Fragment key={workout.id}>
                  {heading && <h2 className="listTitle">{current}</h2>}
                  <WorkoutCard workout={workout} notes={notes} />
                </Fragment>
              );
            })}
          </div>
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
