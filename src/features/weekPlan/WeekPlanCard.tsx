import { useState } from "react";
import { dayStart } from "../../core/calendar";
import { weekdayOf, type PlannedSession } from "../../core/weekPlan";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates } from "../../store/selectors";
import { Icon } from "../../ui/components/Icon";
import { startWorkout } from "../../ui/startWorkout";
import { MovePrompt } from "./MovePrompt";
import { useWeekPlan } from "./useWeekPlan";
import { WeekPlanForm } from "./WeekPlanForm";
import "./weekPlan.scss";

/** What is due today, what was missed this week and what comes next; without a plan, the way to one. */
export function WeekPlanCard() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const hasTemplates = useAppSelector((state) => selectTemplates(state).length > 0);
  const { planned, agenda, now, move } = useWeekPlan();
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState<PlannedSession | null>(null);
  if (!hasTemplates) {
    return null;
  }
  const { today, missed, next } = agenda;
  const keyOf = ({ template, from }: PlannedSession) => `${template.id} ${from}`;
  const dayOf = (session: PlannedSession) => format.weekdayName(weekdayOf(session.day));
  const moveButton = (session: PlannedSession) => (
    <button
      type="button"
      className="iconButton"
      aria-label={m.weekPlan.moveNamed(session.template.name)}
      title={m.weekPlan.move}
      onClick={() => setMoving(session)}
    >
      <Icon name="swap" />
    </button>
  );

  return (
    <section className="card weekPlan" aria-label={m.weekPlan.title}>
      <div className="weekPlan__line">
        <h2 className="weekPlan__title">{m.weekPlan.title}</h2>
        <button
          type="button"
          className="button button--quiet button--small"
          aria-label={planned ? m.weekPlan.edit : undefined}
          onClick={() => setEditing(true)}
        >
          {planned ? m.common.edit : m.weekPlan.setUp}
        </button>
      </div>
      {!planned && <p className="hint">{m.weekPlan.intro}</p>}
      {planned && today.length === 0 && <p>{m.weekPlan.restToday}</p>}
      {today.map((session) =>
        session.done ? (
          <p key={keyOf(session)} className="weekPlan__done">
            <Icon name="check" /> {m.weekPlan.done(session.template.name)}
          </p>
        ) : (
          <div key={keyOf(session)} className="weekPlan__line">
            <button
              type="button"
              className="button button--primary button--large weekPlan__start"
              onClick={() => dispatch(startWorkout(m, session.template))}
            >
              {m.weekPlan.today(session.template.name)}
            </button>
            {moveButton(session)}
          </div>
        ),
      )}
      {missed.map((session) => (
        <div key={keyOf(session)} className="weekPlan__line">
          <p>{m.weekPlan.missed(session.template.name, dayOf(session))}</p>
          <button
            type="button"
            className="button button--small"
            aria-label={`${m.weekPlan.toToday}: ${session.template.name}`}
            onClick={() => move(session, dayStart(now))}
          >
            {m.weekPlan.toToday}
          </button>
        </div>
      ))}
      {next && today.every((session) => session.done) && (
        <div className="weekPlan__line">
          <p className="hint">{m.weekPlan.next(next.template.name, dayOf(next))}</p>
          {moveButton(next)}
        </div>
      )}
      {editing && <WeekPlanForm onClose={() => setEditing(false)} />}
      {moving && <MovePrompt session={moving} onClose={() => setMoving(null)} />}
    </section>
  );
}
