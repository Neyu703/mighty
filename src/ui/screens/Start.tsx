import { toTemplate } from "../../core/workout";
import { Programmes } from "../../features/programmes/Programmes";
import { NextUp } from "../../features/templates/NextUp";
import { TemplateList } from "../../features/templates/TemplateList";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { BackupReminder } from "../components/BackupReminder";
import { ImportButton } from "../components/ImportButton";
import { ImportTemplate } from "../components/ImportTemplate";
import { WeekGlance } from "../components/WeekGlance";
import { LogPastWorkout } from "../components/LogPastWorkout";
import { startWorkout } from "../startWorkout";

export function Start({ remindBackup }: { remindBackup: boolean }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const last = useAppSelector(selectWorkouts)[0];
  const hasHistory = last !== undefined;

  return (
    <>
      <h1 className="pageTitle">{m.start.title}</h1>
      <button type="button" className="button button--primary button--large" onClick={() => dispatch(startWorkout(m))}>
        {m.start.quickStart}
      </button>
      {last && (
        <button
          type="button"
          className="button button--large"
          onClick={() => dispatch(startWorkout(m, toTemplate(last)))}
        >
          {m.start.repeat(last.name)}
        </button>
      )}
      <NextUp />
      <LogPastWorkout />
      {!hasHistory && <ImportButton className="button" />}
      {remindBackup && <BackupReminder />}
      <Programmes />
      <ImportTemplate />
      <TemplateList />
      <WeekGlance />
    </>
  );
}
