import { useState } from "react";
import { newId } from "../../core/ids";
import type { Template } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectTemplates, selectWorkouts } from "../../store/selectors";
import { editorSlice, settingsSlice, templatesSlice, uiSlice } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";
import { MuscleCoverage } from "../../ui/components/MuscleCoverage";
import { ShareTemplate } from "../../ui/components/ShareTemplate";
import { Prompt } from "../../ui/components/Prompt";
import { startWorkout } from "../../ui/startWorkout";
import { ShortOnTime } from "../trim/ShortOnTime";
import { daysBetween, estimatedMinutes, folderSections, lastTrained } from "./logic";

type Open = { template: Template; view: "preview" | "menu" | "folder" } | null;

/** The templates of the start page: cards by folder, each with its own menu. */
export function TemplateList() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const templates = useAppSelector(selectTemplates);
  const exercises = useAppSelector(selectExerciseMap);
  const workouts = useAppSelector(selectWorkouts);
  const settings = useAppSelector((state) => state.settings);
  const [open, setOpen] = useState<Open>(null);
  const [folded, setFolded] = useState<string[]>([]);
  const [newFolder, setNewFolder] = useState("");
  /** The folder whose menu is open, with the name being typed. */
  const [editing, setEditing] = useState<{ folder: string; name: string } | null>(null);
  const sections = folderSections(templates);
  const folders = sections.map((section) => section.folder).filter(Boolean);
  const close = () => {
    setOpen(null);
    setNewFolder("");
  };
  const save = (...changed: Template[]) => dispatch(templatesSlice.actions.saved(changed));
  const start = (template: Template) => {
    dispatch(startWorkout(m, template));
    close();
  };
  const edit = (template: Template) => {
    dispatch(editorSlice.actions.templateOpened(template));
    dispatch(uiSlice.actions.uiChanged({ editor: "template" }));
    close();
  };
  const remove = (template: Template) => {
    dispatch(templatesSlice.actions.removed(template.id));
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "templateRemoved", template } }));
    close();
  };
  const move = (folder: string) => {
    save({ ...open!.template, folder: folder.trim() });
    close();
  };
  const rotate = (folder: string, on: boolean, instead = "") => {
    const others = settings.rotationFolders.filter((item) => item !== folder && item !== instead);
    const rotationFolders = [...others, ...(on ? [folder] : []), ...(instead ? [instead] : [])];
    dispatch(settingsSlice.actions.settingsChanged({ rotationFolders }));
  };
  /** Renames a folder, or dissolves it when the new name is empty; its templates stay. */
  const renameFolder = (folder: string, name: string) => {
    save(
      ...templates.filter((template) => template.folder === folder).map((template) => ({ ...template, folder: name })),
    );
    // The mark follows the new name and goes with the folder
    if (settings.rotationFolders.includes(folder)) {
      rotate(folder, false, name);
    }
    setEditing(null);
  };
  const names = (template: Template) =>
    template.exercises.map((entry) => exercises.get(entry.exerciseId)?.name ?? "?").join(", ") || m.start.emptyTemplate;
  const ago = (template: Template) => {
    const trained = lastTrained(template, workouts);
    return trained === null ? null : m.start.daysAgo(daysBetween(trained, Date.now()));
  };

  const facts = (template: Template) => {
    const minutes = estimatedMinutes(template, workouts, settings);
    return [minutes === null ? null : m.start.takes(minutes), ago(template)].filter(Boolean).join(" · ");
  };

  return (
    <>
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
      {templates.length === 0 && <p className="empty">{m.start.noTemplates}</p>}
      {sections.map(({ folder, templates: inFolder }) => (
        <section key={folder} className="folder">
          {folders.length > 0 && (
            <div className="folder__bar">
              <button
                type="button"
                className="folder__head"
                aria-expanded={!folded.includes(folder)}
                onClick={() =>
                  setFolded(folded.includes(folder) ? folded.filter((item) => item !== folder) : [...folded, folder])
                }
              >
                <Icon name="down" />
                {folder || m.start.noFolder} ({inFolder.length})
              </button>
              {folder && (
                <button
                  type="button"
                  className="templateCard__more folder__more"
                  aria-label={`${m.start.folderOptions}: ${folder}`}
                  onClick={() => setEditing({ folder, name: folder })}
                >
                  <Icon name="more" />
                </button>
              )}
            </div>
          )}
          {!folded.includes(folder) && (
            <div className="templates">
              {inFolder.map((template) => (
                <article key={template.id} className="templateCard">
                  <button
                    type="button"
                    className="templateCard__open"
                    onClick={() => setOpen({ template, view: "preview" })}
                  >
                    <span className="templateCard__name">{template.name}</span>
                    <span className="templateCard__exercises">{names(template)}</span>
                    {facts(template) && (
                      <span className="templateCard__ago">
                        <Icon name="history" /> {facts(template)}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="templateCard__more"
                    aria-label={`${m.start.templateOptions}: ${template.name}`}
                    onClick={() => setOpen({ template, view: "menu" })}
                  >
                    <Icon name="more" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
      {editing && (
        <Prompt title={editing.folder} onClose={() => setEditing(null)}>
          <form
            className="folder__new"
            onSubmit={(event) => {
              event.preventDefault();
              if (editing.name.trim()) {
                renameFolder(editing.folder, editing.name.trim());
              }
            }}
          >
            <input
              className="textInput"
              aria-label={m.start.folderName}
              value={editing.name}
              maxLength={40}
              onChange={(event) => setEditing({ ...editing, name: event.target.value })}
            />
            <button type="submit" className="button button--primary" disabled={!editing.name.trim()}>
              {m.common.save}
            </button>
          </form>
          <label className="row row--static">
            <span className="row__text">{m.start.rotation}</span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={settings.rotationFolders.includes(editing.folder)}
              onChange={(event) => rotate(editing.folder, event.target.checked)}
            />
          </label>
          <p className="hint">{m.start.rotationHint}</p>
          <button type="button" className="button button--danger" onClick={() => renameFolder(editing.folder, "")}>
            {m.start.removeFolder}
          </button>
        </Prompt>
      )}
      {open?.view === "preview" && (
        <Prompt title={open.template.name} onClose={close}>
          <ul className="templatePreview">
            {open.template.exercises.map((entry) => (
              <li key={entry.id}>
                {entry.sets.length} × {exercises.get(entry.exerciseId)?.name ?? "?"}
              </li>
            ))}
          </ul>
          <button type="button" className="button button--primary" onClick={() => start(open.template)}>
            {m.start.start}
          </button>
          <ShortOnTime
            template={open.template}
            usualMinutes={estimatedMinutes(open.template, workouts, settings) ?? 0}
            onStart={(exercises) => {
              dispatch(startWorkout(m, { ...open.template, exercises }, undefined, true));
              close();
            }}
          />
          <MuscleCoverage exercises={open.template.exercises} />
          <ShareTemplate template={open.template} />
        </Prompt>
      )}
      {open?.view === "menu" && (
        <Prompt title={open.template.name} onClose={close}>
          <button type="button" className="button" onClick={() => edit(open.template)}>
            {m.common.edit}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              save({ ...open.template, id: newId(), name: m.start.copyName(open.template.name) });
              close();
            }}
          >
            {m.start.duplicate}
          </button>
          <button type="button" className="button" onClick={() => setOpen({ ...open, view: "folder" })}>
            {m.start.moveToFolder}
          </button>
          <button type="button" className="button button--danger" onClick={() => remove(open.template)}>
            {m.start.deleteTemplate}
          </button>
        </Prompt>
      )}
      {open?.view === "folder" && (
        <Prompt title={m.start.moveToFolder} onClose={close}>
          {["", ...folders]
            .filter((folder) => folder !== (open.template.folder ?? ""))
            .map((folder) => (
              <button key={folder} type="button" className="button" onClick={() => move(folder)}>
                {folder || m.start.noFolder}
              </button>
            ))}
          <form
            className="folder__new"
            onSubmit={(event) => {
              event.preventDefault();
              if (newFolder.trim()) {
                move(newFolder);
              }
            }}
          >
            <input
              className="textInput"
              aria-label={m.start.newFolder}
              placeholder={m.start.newFolder}
              value={newFolder}
              maxLength={40}
              onChange={(event) => setNewFolder(event.target.value)}
            />
            <button type="submit" className="button button--primary" disabled={!newFolder.trim()}>
              {m.common.save}
            </button>
          </form>
        </Prompt>
      )}
    </>
  );
}
