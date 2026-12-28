import { useState } from "react";
import { awayOn } from "../../core/away";
import { monthStart, timeOf, workoutsByDay } from "../../core/calendar";
import type { Workout } from "../../core/types";
import { AwayDialog } from "../../features/away/AwayDialog";
import { AwayRow } from "../../features/away/AwayRow";
import { Calendar } from "../../features/calendar/Calendar";
import { YearGrid } from "../../features/calendar/YearGrid";
import { PlannedRow } from "../../features/weekPlan/PlannedRow";
import { useWeekPlan } from "../../features/weekPlan/useWeekPlan";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { Choice } from "../charts/Choice";
import { Icon } from "../components/Icon";
import { WorkoutCard } from "./WorkoutCard";

/** How many months ahead the planned days can be looked at. */
const MONTHS_AHEAD = 2;

/** The training days by month or year, with what is planned and the time off. */
export function CalendarView({ workouts }: { workouts: Workout[] }) {
  const m = useMessages();
  const [now] = useState(Date.now);
  const [month, setMonth] = useState(() => monthStart(now));
  const [selected, setSelected] = useState<number | null>(null);
  /** First day of the year on show, or null for the month. */
  const [year, setYear] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);
  const days = workoutsByDay(workouts);
  const trained = new Map([...days].map(([day, list]) => [day, list.length]));
  const picked = selected === null ? [] : (days.get(selected) ?? []);
  const { planned: isPlanned, sessionsOf } = useWeekPlan();
  const away = useAppSelector((state) => state.settings.away);
  const [adding, setAdding] = useState(false);
  const open = sessionsOf(month).filter((session) => !session.done && !awayOn(away, session.day));
  const off = selected === null ? undefined : awayOn(away, selected);
  const ends = away.map(({ to }) => monthStart(timeOf(to)));
  const planned = new Map(
    open.map(({ day }) => {
      const onDay = open.filter((session) => session.day === day);
      return [
        day,
        { names: onDay.map(({ template }) => template.name), moved: onDay.some((session) => session.from !== day) },
      ];
    }),
  );
  const due = open.filter((session) => session.day === selected);
  const empty =
    planned.size === 0 &&
    !away.some(({ from, to }) => monthStart(timeOf(from)) <= month && month <= monthStart(timeOf(to))) &&
    ![...days.keys()].some((day) => monthStart(day) === month);

  const first = monthStart(Math.min(workouts.at(-1)?.startedAt ?? now, ...away.map(({ from }) => timeOf(from))));
  const last = Math.max(monthStart(now, isPlanned ? MONTHS_AHEAD : 0), ...ends);
  const yearOf = (time: number) => new Date(new Date(time).getFullYear(), 0, 1).getTime();
  const spans = (
    <Choice
      look="segments"
      label={m.calendar.span}
      options={[
        ["month", m.calendar.spans.month],
        ["year", m.calendar.spans.year],
      ]}
      value={year === null ? "month" : "year"}
      onPick={(span) => {
        setOpened(false);
        setYear(span === "year" ? yearOf(month) : null);
      }}
    />
  );

  if (year !== null) {
    return (
      <>
        {spans}
        <YearGrid
          year={year}
          workouts={workouts}
          away={away}
          first={first}
          last={last}
          now={now}
          onYear={setYear}
          onMonth={(picked) => {
            setMonth(picked);
            setSelected(null);
            setOpened(true);
            setYear(null);
          }}
        />
      </>
    );
  }
  return (
    <>
      {spans}
      <Calendar
        focused={opened}
        month={month}
        trained={trained}
        planned={planned}
        away={away}
        selected={selected}
        first={first}
        last={last}
        now={now}
        onMonth={(next) => {
          setMonth(next);
          setSelected(null);
        }}
        onSelect={setSelected}
      />
      {off && (
        <div className="list">
          <AwayRow key={off.id} entry={off} />
        </div>
      )}
      {picked.map((workout) => (
        <WorkoutCard key={workout.id} workout={workout} />
      ))}
      {due.length > 0 && (
        <div className="list">
          {due.map((session) => (
            <PlannedRow key={`${session.template.id} ${session.from}`} session={session} />
          ))}
        </div>
      )}
      {picked.length + due.length === 0 && !off && <p className="empty">{empty ? m.calendar.none : m.calendar.pick}</p>}
      <button type="button" className="button button--quiet" onClick={() => setAdding(true)}>
        <Icon name="plus" /> {m.away.add}
      </button>
      {adding && <AwayDialog onClose={() => setAdding(false)} />}
    </>
  );
}
