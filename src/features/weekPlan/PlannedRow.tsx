import { useState } from "react";
import { dayStart } from "../../core/calendar";
import type { PlannedSession } from "../../core/weekPlan";
import { useFormat, useMessages } from "../../i18n";
import { MovePrompt } from "./MovePrompt";
import { useWeekPlan } from "./useWeekPlan";

/** One open session of a day in the calendar, with where it came from. */
export function PlannedRow({ session }: { session: PlannedSession }) {
  const m = useMessages();
  const format = useFormat();
  const { now } = useWeekPlan();
  const [moving, setMoving] = useState(false);
  const { template, day, from } = session;
  const notes = [
    day < dayStart(now) && m.weekPlan.missedNow,
    from !== day && m.weekPlan.from(format.dayMonth(from)),
  ].filter(Boolean);

  return (
    <div className="row row--static">
      <span className="row__text">
        <span>{template.name}</span>
        {notes.length > 0 && <small>{notes.join(" · ")}</small>}
      </span>
      <button type="button" className="button button--quiet button--small" onClick={() => setMoving(true)}>
        {m.weekPlan.move}
      </button>
      {moving && <MovePrompt session={session} onClose={() => setMoving(false)} />}
    </div>
  );
}
