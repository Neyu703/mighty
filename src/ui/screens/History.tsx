import { useState, Fragment } from "react";
import { searchWorkouts } from "../../core/search";
import { useWeekPlan } from "../../features/weekPlan/useWeekPlan";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { Choice } from "../charts/Choice";
import { BestLifts } from "./BestLifts";
import { Body } from "./Body";
import { CalendarView } from "./CalendarView";
import { TrainingStats } from "./TrainingStats";
import { WorkoutCard } from "./WorkoutCard";
import { useWorkoutStats } from "./useWorkoutStats";

const PAGE = 30;
export function History() {
  const m = useMessages();
  const format = useFormat();
  const workouts = useAppSelector(selectWorkouts);
  const { exercises } = useWorkoutStats();
  const { planned } = useWeekPlan();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<"log" | "calendar" | "stats" | "records" | "body">("log");
  const needle = query.trim();
  const found = searchWorkouts(workouts, query, (id) => {
    // Either language finds it, and what else it is called
    const { name, englishName, germanName, aliases = [] } = exercises.get(id) ?? {};
    return [name, englishName ?? germanName, ...aliases].filter(Boolean).join(" ");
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
      ) : view === "calendar" && (workouts.length > 0 || planned) ? (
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
