import { useEffect, useState, type ChangeEvent } from "react";
import { LINK_KEY, readTemplate, type SharedTemplate } from "../../core/templateShare";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectExercises } from "../../store/selectors";
import { exercisesSlice, templatesSlice, uiSlice } from "../../store/slices";
import { Prompt } from "./Prompt";

/** The fragment of a shared link; taken out of the address so a reload does not ask again. */
function takeLink(): string {
  if (!location.hash.startsWith(`#${LINK_KEY}=`)) {
    return "";
  }
  const link = location.href;
  history.replaceState(null, "", location.pathname + location.search);
  return link;
}

/**
 * Button for the installed app, where a link or file is pasted or picked, and the preview that a
 * shared link opens right away.
 */
export function ImportTemplate() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const known = useAppSelector(selectExercises);
  const names = useAppSelector(selectExerciseMap);
  const [input, setInput] = useState<string | null>(null);

  useEffect(() => {
    const open = () => {
      const link = takeLink();
      if (link) {
        setInput(link);
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  const shared: SharedTemplate | null = input ? readTemplate(input, known) : null;
  const close = () => setInput(null);
  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setInput(await file.text());
    }
  };
  const nameOf = (id: string) =>
    names.get(id)?.name ?? shared?.exercises.find((exercise) => exercise.id === id)?.name ?? "?";
  const add = ({ template, exercises }: SharedTemplate) => {
    dispatch(exercisesSlice.actions.saved(exercises));
    dispatch(templatesSlice.actions.saved([template]));
    dispatch(uiSlice.actions.uiChanged({ tab: "workout" }));
    close();
  };

  return (
    <>
      <button type="button" className="button button--quiet" onClick={() => setInput("")}>
        {m.templateShare.import}
      </button>
      {input !== null && !shared && (
        <Prompt title={m.templateShare.import} onClose={close}>
          <textarea
            className="textInput"
            rows={3}
            aria-label={m.templateShare.paste}
            placeholder={m.templateShare.paste}
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          {input !== "" && (
            <p className="exercise__warning" role="alert">
              {m.templateShare.broken}
            </p>
          )}
          <label className="button">
            {m.templateShare.pickFile}
            <input type="file" accept=".json,application/json" className="visuallyHidden" onChange={pick} />
          </label>
          <button type="button" className="button button--quiet" onClick={close}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
      {shared && (
        <Prompt
          title={shared.template.name}
          body={shared.template.exercises
            .map((entry) => `${entry.sets.length} × ${nameOf(entry.exerciseId)}`)
            .join(", ")}
          onClose={close}
        >
          {shared.exercises.length > 0 && (
            <p className="hint">{m.templateShare.newExercises(shared.exercises.length)}</p>
          )}
          <button type="button" className="button button--primary" onClick={() => add(shared)}>
            {m.templateShare.add}
          </button>
          <button type="button" className="button" onClick={close}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}
