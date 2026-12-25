import { updatedFrom } from "../../core/templates";
import { toTemplate } from "../../core/workout";
import { useMessages } from "../../i18n";
import { Prompt } from "../../shared/ui/Prompt";
import { useAppDispatch, useAppSelector } from "../../store";
import { templatesSlice, uiSlice } from "../../store/slices";
import type { Template } from "../../core/types";

/** Asks once, after a workout that differed from its template, what should happen to the template. */
export function TemplateOffer({ workoutId }: { workoutId: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workout = useAppSelector((state) => state.history[workoutId]);
  const template = useAppSelector((state) => state.templates[workout?.templateId ?? ""]);
  if (!workout || !template) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ templateOfferId: null }));
  const save = (next: Template) => {
    dispatch(templatesSlice.actions.saved([next]));
    close();
  };

  return (
    <Prompt title={m.templateOffer.title(template.name)} body={m.templateOffer.body} onClose={close}>
      <button type="button" className="button button--primary" onClick={() => save(updatedFrom(template, workout))}>
        {m.templateOffer.update}
      </button>
      <button type="button" className="button" onClick={() => save(toTemplate(workout))}>
        {m.templateOffer.saveNew}
      </button>
      <button type="button" className="button button--quiet" onClick={close}>
        {m.templateOffer.keep}
      </button>
    </Prompt>
  );
}
