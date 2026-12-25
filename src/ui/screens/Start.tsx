import { useState } from "react";
import { newId } from "../../core/ids";
import { toTemplate } from "../../core/workout";
import type { Template } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectTemplates, selectWorkouts } from "../../store/selectors";
import { editorSlice, templatesSlice, uiSlice } from "../../store/slices";
import { BackupReminder } from "../components/BackupReminder";
import { Icon } from "../components/Icon";
import { ImportButton } from "../components/ImportButton";
import { MuscleCoverage } from "../components/MuscleCoverage";
import { ImportTemplate } from "../components/ImportTemplate";
import { ShareTemplate } from "../components/ShareTemplate";
import { WeekGlance } from "../components/WeekGlance";
import { LogPastWorkout } from "../components/LogPastWorkout";
import { Prompt } from "../components/Prompt";
import { startWorkout } from "../startWorkout";

export function Start() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const templates = useAppSelector(selectTemplates);
  const exercises = useAppSelector(selectExerciseMap);
  const last = useAppSelector(selectWorkouts)[0];
  const hasHistory = last !== undefined;
  const [open, setOpen] = useState<Template | null>(null);
  const [removing, setRemoving] = useState(false);
  const close = () => {
    setOpen(null);
    setRemoving(false);
  };
  const edit = (template: Template) => {
    dispatch(editorSlice.actions.templateOpened(template));
    dispatch(uiSlice.actions.uiChanged({ editor: "template" }));
    close();
  };
  const summary = (template: Template) =>
    template.exercises
      .map((entry) => `${entry.sets.length} × ${exercises.get(entry.exerciseId)?.name ?? "?"}`)
      .join(", ") || m.start.emptyTemplate;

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
      <LogPastWorkout />
      {!hasHistory && <ImportButton className="button" />}
      <BackupReminder />
      <WeekGlance />
      <div className="listHeader">
        <h2 className="listTitle">{m.start.templates}</h2>
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => edit({ id: newId(), name: "", notes: "", exercises: [] })}
        >
          <Icon name="plus" /> {m.start.newTemplate}
        </button>
      </div>
      <ImportTemplate />
      {templates.length === 0 && <p className="empty">{m.start.noTemplates}</p>}
      <div className="templates">
        {templates.map((template) => (
          <div key={template.id} className="template">
            <button type="button" className="card card--button" onClick={() => setOpen(template)}>
              <span className="card__title">{template.name}</span>
              <span className="hint">{summary(template)}</span>
            </button>
            <button
              type="button"
              className="button button--primary button--small"
              aria-label={`${m.start.start}: ${template.name}`}
              onClick={() => dispatch(startWorkout(m, template))}
            >
              {m.start.start}
            </button>
          </div>
        ))}
      </div>
      {open && !removing && (
        <Prompt title={open.name} body={summary(open)} onClose={close}>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              dispatch(startWorkout(m, open));
              close();
            }}
          >
            {m.start.start}
          </button>
          <MuscleCoverage exercises={open.exercises} />
          <ShareTemplate template={open} />
          <button type="button" className="button" onClick={() => edit(open)}>
            {m.common.edit}
          </button>
          <button type="button" className="button button--danger" onClick={() => setRemoving(true)}>
            {m.start.deleteTemplate}
          </button>
        </Prompt>
      )}
      {open && removing && (
        <Prompt title={`${m.start.deleteTemplate}: ${open.name}`} body={m.start.deleteTemplateBody} onClose={close}>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              dispatch(templatesSlice.actions.removed(open.id));
              close();
            }}
          >
            {m.common.delete}
          </button>
          <button type="button" className="button" onClick={close}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}
