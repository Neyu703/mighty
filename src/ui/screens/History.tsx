import { Rating } from "../../features/rating/Rating";
import { ShareImage } from "../../features/shareImage/ShareImage";
import { minutesOf, withTime } from "../../core/workoutTime";
import { TimeDialog } from "../components/TimeDialog";
import { useState, Fragment } from "react";
import { monthStart, workoutsByDay } from "../../core/calendar";

import { searchWorkouts } from "../../core/search";
import { workoutVolume } from "../../core/stats";
import type { SessionRating, Workout } from "../../core/types";
import { toTemplate } from "../../core/workout";
import { formatClock, fromKg } from "../../core/units";
import { Calendar } from "../../features/calendar/Calendar";
import { useFormat, useMessages } from "../../i18n";
import { effortMark } from "../../core/effort";
import { useAppDispatch, useAppSelector } from "../../store";
import {
  selectBodyKgAt,
  selectVolumeFactor,
  selectExerciseMap,
  selectWorkouts,
  selectUnitOf,
} from "../../store/selectors";
import { editorSlice, historySlice, templatesSlice, uiSlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { Prompt } from "../components/Prompt";
import { Sheet } from "../components/Sheet";
import { setSummary } from "../setValues";
import { startWorkout } from "../startWorkout";
import { BestLifts } from "./BestLifts";
import { Body } from "./Body";
import { TrainingStats } from "./TrainingStats";
import { ChangeNote, Comparison, useComparison } from "./WorkoutChanges";

const PAGE = 30;

function useStats() {
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  return {
    exercises,
    unit,
    line(workout: Workout) {
      const volume = workoutVolume(
        workout,
        (id) => exercises.get(id)?.measurement ?? "reps",
        bodyKgAt(workout.startedAt),
        factorOf,
      );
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
  const { exercises, line } = useStats();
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
  const { exercises } = useStats();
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

export function WorkoutDetail({ workoutId }: { workoutId: string }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const effortScale = useAppSelector((state) => state.settings.effortScale);
  const workout = useAppSelector((state) => state.history[workoutId]);
  const { exercises, line } = useStats();
  const unitOf = useAppSelector(selectUnitOf);
  const [removing, setRemoving] = useState(false);
  const [retiming, setRetiming] = useState(false);
  const [saved, setSaved] = useState(false);
  const comparison = useComparison(workout);
  if (!workout) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ historyId: null }));
  return (
    <Sheet title={workout.name} onClose={close}>
      <p className="hint">{line(workout)}</p>
      {workout.notes && <p className="notes">{workout.notes}</p>}
      <Rating workout={workout} />
      {workout.exercises.map((entry) => (
        <section key={entry.id} className={`card${entry.supersetId ? " exercise--superset" : ""}`}>
          <div className="changeHead">
            <button
              type="button"
              className="exercise__name"
              onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: entry.exerciseId }))}
            >
              {exercises.get(entry.exerciseId)?.name ?? "?"}
            </button>
            <ChangeNote comparison={comparison} exerciseId={entry.exerciseId} />
          </div>
          {entry.notes && <p className="notes">{entry.notes}</p>}
          <ol className="setLines">
            {entry.sets.map((set) => (
              <li key={set.id}>
                {set.type !== "normal" && <span className="tag">{m.editor.typeMarks[set.type]}</span>}{" "}
                {format.decimals(setSummary(set, unitOf(entry.exerciseId)))}
                {set.rpe !== null && ` ${effortMark(set.rpe, effortScale)}`}
                {set.notes && <small> · {set.notes}</small>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <Comparison comparison={comparison} />
      <button
        type="button"
        className="button button--primary"
        onClick={() => dispatch(startWorkout(m, toTemplate(workout)))}
      >
        {m.history.repeat}
      </button>
      <ShareImage workout={workout} />
      <button
        type="button"
        className="button"
        onClick={() => {
          dispatch(editorSlice.actions.pastOpened(workout));
          dispatch(uiSlice.actions.uiChanged({ editor: "past" }));
        }}
      >
        {m.common.edit}
      </button>
      <button type="button" className="button" onClick={() => setRetiming(true)}>
        {m.workoutTime.change}
      </button>
      {retiming && (
        <TimeDialog
          title={m.workoutTime.change}
          confirm={m.common.save}
          startedAt={workout.startedAt}
          minutes={minutesOf(workout)}
          onConfirm={(startedAt, minutes) => {
            dispatch(historySlice.actions.saved([withTime(workout, startedAt, minutes)]));
            setRetiming(false);
          }}
          onClose={() => setRetiming(false)}
        />
      )}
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
