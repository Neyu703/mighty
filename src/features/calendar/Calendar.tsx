import { awayOn, type Away } from "../../core/away";
import { dayStart, monthCells, monthStart } from "../../core/calendar";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import "./calendar.scss";

/** 5 January 2026 is a Monday; the column headings are named after that week. */
const WEEK = Array.from({ length: 7 }, (_, index) => new Date(2026, 0, 5 + index).getTime());

/** Outside the component, so that it only runs when the heading appears. */
const takeFocus = (heading: HTMLElement | null) => heading?.focus({ preventScroll: true });

interface CalendarProps {
  /** Opened from the year, whose focused month is gone. */
  focused: boolean;
  /** First day of the shown month. */
  month: number;
  /** Number of workouts per day. */
  trained: ReadonlyMap<number, number>;
  /** What is still open per day; `moved` if a session came from another day. */
  planned: ReadonlyMap<number, { names: string[]; moved: boolean }>;
  /** Time off, which is marked with its reason. */
  away: readonly Away[];
  selected: number | null;
  /** Earliest month that can be browsed to. */
  first: number;
  /** Latest month that can be browsed to. */
  last: number;
  now: number;
  onMonth: (month: number) => void;
  onSelect: (day: number) => void;
}

/** One month with the training days filled in, the planned ones outlined and time off marked; only those can be opened. */
export function Calendar({
  focused,
  month,
  trained,
  planned,
  away,
  selected,
  first,
  last,
  now,
  onMonth,
  onSelect,
}: CalendarProps) {
  const m = useMessages();
  const format = useFormat();
  const today = dayStart(now);

  return (
    <section className="card calendar">
      <header className="calendar__bar">
        <button
          type="button"
          className="iconButton"
          aria-label={m.calendar.previous}
          title={m.calendar.previous}
          disabled={month <= first}
          onClick={() => onMonth(monthStart(month, -1))}
        >
          <Icon name="back" />
        </button>
        <h2 ref={focused ? takeFocus : undefined} tabIndex={-1} aria-live="polite">
          {format.month(month)}
        </h2>
        <button
          type="button"
          className="iconButton"
          aria-label={m.calendar.next}
          title={m.calendar.next}
          disabled={month >= last}
          onClick={() => onMonth(monthStart(month, 1))}
        >
          <Icon name="chevron" />
        </button>
      </header>
      <div className="calendar__grid">
        {WEEK.map((day) => (
          <span key={day} className="calendar__weekday" aria-hidden="true">
            {format.weekday(day)}
          </span>
        ))}
        {monthCells(month).map((day, index) => {
          if (day === null) {
            return <span key={`blank${index}`} />;
          }
          const count = trained.get(day) ?? 0;
          const off = awayOn(away, day);
          const plan = off ? undefined : planned.get(day);
          const names = `calendar__day${day === today ? " calendar__day--today" : ""}`;
          const about = [
            format.day(day),
            count > 0 && m.calendar.workouts(count),
            off && m.away.reasons[off.reason],
            plan && m.calendar.planned(plan.names.join(", ")),
            plan?.moved && m.calendar.moved,
          ];
          const number = new Date(day).getDate();
          return count === 0 && !plan && !off ? (
            <span key={day} className={names}>
              <span>{number}</span>
            </span>
          ) : (
            <button
              key={day}
              type="button"
              className={`${names} calendar__day--open${count > 0 ? " calendar__day--trained" : ""}${plan ? " calendar__day--planned" : ""}${off ? " calendar__day--away" : ""}`}
              aria-pressed={selected === day}
              aria-label={about.filter(Boolean).join(", ")}
              onClick={() => onSelect(day)}
            >
              <span>{number}</span>
              {off && <Icon name={off.reason} />}
              {count > 1 && !off && <small aria-hidden="true">{count}×</small>}
              {plan?.moved && <Icon name="swap" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
