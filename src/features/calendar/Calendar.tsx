import { dayStart, monthCells, monthStart } from "../../core/calendar";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import "./calendar.scss";

/** 5 January 2026 is a Monday; the column headings are named after that week. */
const WEEK = Array.from({ length: 7 }, (_, index) => new Date(2026, 0, 5 + index).getTime());

interface CalendarProps {
  /** First day of the shown month. */
  month: number;
  /** Number of workouts per day. */
  trained: ReadonlyMap<number, number>;
  selected: number | null;
  /** Earliest month that can be browsed to. */
  first: number;
  now: number;
  onMonth: (month: number) => void;
  onSelect: (day: number) => void;
}

/** One month with the training days filled in; only those can be opened. */
export function Calendar({ month, trained, selected, first, now, onMonth, onSelect }: CalendarProps) {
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
        <h2 aria-live="polite">{format.month(month)}</h2>
        <button
          type="button"
          className="iconButton"
          aria-label={m.calendar.next}
          title={m.calendar.next}
          disabled={month >= monthStart(now)}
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
          const names = `calendar__day${day === today ? " calendar__day--today" : ""}`;
          const number = new Date(day).getDate();
          return count === 0 ? (
            <span key={day} className={names}>
              <span>{number}</span>
            </span>
          ) : (
            <button
              key={day}
              type="button"
              className={`${names} calendar__day--trained`}
              aria-pressed={selected === day}
              aria-label={`${format.day(day)}, ${m.calendar.workouts(count)}`}
              onClick={() => onSelect(day)}
            >
              <span>{number}</span>
              {count > 1 && <small aria-hidden="true">{count}×</small>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
