import { useEffect, useState } from "react";
import { awayOn } from "../../core/away";
import { monthStart } from "../../core/calendar";
import { addDays, agendaOf, hasPlan, moveSession, weekSessions, type PlannedSession } from "../../core/weekPlan";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates, selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";

/** The planned week with what has become of it. */
export function useWeekPlan() {
  const dispatch = useAppDispatch();
  const plan = useAppSelector((state) => state.settings.weekPlan);
  const templates = useAppSelector(selectTemplates);
  const workouts = useAppSelector(selectWorkouts);
  const away = useAppSelector((state) => state.settings.away);
  const [now, setNow] = useState(Date.now);
  // An installed app is often only put aside, and what it calls today is over by the next morning
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);

  return {
    plan,
    now,
    planned: hasPlan(plan),
    agenda: agendaOf(plan, templates, workouts, now, (day) => awayOn(away, day) !== undefined),
    /** The sessions of a month, from the current week on: what was planned before is not kept. */
    sessionsOf: (month: number): PlannedSession[] => {
      const end = monthStart(month, 1);
      const sessions: PlannedSession[] = [];
      for (let week = Math.max(month, now); week < addDays(end, 7); week = addDays(week, 7)) {
        sessions.push(...weekSessions(plan, templates, workouts, week));
      }
      return sessions.filter(({ day }) => day >= month && day < end);
    },
    move: (session: PlannedSession, to: number) => {
      dispatch(settingsSlice.actions.settingsChanged({ weekPlan: moveSession(plan, session, to) }));
    },
  };
}
