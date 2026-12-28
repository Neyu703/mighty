import { awayOn, type Away } from "../../core/away";
import { dayStart, dayLevels, monthCells, monthStart, workoutsByDay } from "../../core/calendar";
import type { Workout } from "../../core/types";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import "./yearGrid.scss";

interface YearGridProps {
  /** First day of the shown year. */
  year: number;
  workouts: Workout[];
  away: readonly Away[];
  /** Earliest and latest month that can be opened. */
  first: number;
  last: number;
  now: number;
  onYear: (year: number) => void;
  onMonth: (month: number) => void;
}

/** Twelve small months, a dot per training day: the more sets, the larger. A tap opens the month. */
export function YearGrid({ year, workouts, away, first, last, now, onYear, onMonth }: YearGridProps) {
  const m = useMessages();
  const format = useFormat();
  const next = monthStart(year, 12);
  const inYear = workouts.filter(({ startedAt }) => startedAt >= year && startedAt < next);
  const levels = dayLevels(inYear);
  const byDay = workoutsByDay(inYear);
  const today = dayStart(now);

  return (
    <section className="card calendar yearGrid">
      <header className="calendar__bar">
        <button
          type="button"
          className="iconButton"
          aria-label={m.calendar.previousYear}
          title={m.calendar.previousYear}
          disabled={first >= year}
          onClick={() => onYear(monthStart(year, -12))}
        >
          <Icon name="back" />
        </button>
        <h2 aria-live="polite">
          {new Date(year).getFullYear()}
          <small>{m.calendar.workouts(inYear.length)}</small>
        </h2>
        <button
          type="button"
          className="iconButton"
          aria-label={m.calendar.nextYear}
          title={m.calendar.nextYear}
          disabled={last < next}
          onClick={() => onYear(next)}
        >
          <Icon name="chevron" />
        </button>
      </header>
      <div className="yearGrid__months">
        {Array.from({ length: 12 }, (_, index) => monthStart(year, index)).map((month) => {
          const cells = monthCells(month);
          const days = cells.filter((day) => day !== null);
          const count = days.reduce((sum, day) => sum + (byDay.get(day)?.length ?? 0), 0);
          const off = new Set(days.flatMap((day) => awayOn(away, day)?.reason ?? []));
          const about = [
            // The name has to hold what is to be seen, for whoever speaks to the phone
            format.monthShort(month),
            m.calendar.workouts(count),
            ...[...off].map((reason) => m.away.reasons[reason]),
          ];
          return (
            <button
              key={month}
              type="button"
              className="yearGrid__month"
              aria-label={about.join(", ")}
              disabled={month < first || month > last}
              onClick={() => onMonth(month)}
            >
              <span>{format.monthShort(month)}</span>
              <span className="yearGrid__days" aria-hidden="true">
                {cells.map((day, index) => {
                  const level = day === null ? undefined : levels.get(day);
                  const marks = [
                    level && `yearGrid__day--${level}`,
                    day !== null && awayOn(away, day) && "yearGrid__day--away",
                    day === today && "yearGrid__day--today",
                  ];
                  return (
                    <i
                      key={day ?? `blank${index}`}
                      className={day === null ? undefined : ["yearGrid__day", ...marks].filter(Boolean).join(" ")}
                    />
                  );
                })}
              </span>
            </button>
          );
        })}
      </div>
      <p className="hint">{m.calendar.yearHint}</p>
    </section>
  );
}
