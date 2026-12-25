import { useState } from "react";
import { fittedBlock } from "../../core/block";
import type { Programme } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectTemplates } from "../../store/selectors";
import { programmesSlice } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";
import { NumberField } from "../../ui/components/NumberDialog";
import { Sheet } from "../../ui/components/Sheet";
import { BlockEditor } from "./BlockEditor";

const MAX_WEEKS = 52;
const MAX_STEP = 10;

/** Name, length and the sessions of one week, picked from the own templates. */
export function ProgrammeForm({ programme, onClose }: { programme: Programme; onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const templates = useAppSelector(selectTemplates);
  const [draft, setDraft] = useState(programme);
  const update = (changes: Partial<Programme>) => setDraft((current) => ({ ...current, ...changes }));
  // Sessions whose template was deleted drop out when the programme is saved
  const sessions = draft.sessions.filter((id) => templates.some((template) => template.id === id));
  const valid = draft.name.trim() !== "" && sessions.length > 0;

  return (
    <Sheet
      title={m.programmes.formTitle}
      onClose={onClose}
      action={
        <button
          type="button"
          className="button button--primary button--small"
          disabled={!valid}
          onClick={() => {
            const block = draft.block && fittedBlock(draft.block, draft.weeks);
            dispatch(programmesSlice.actions.saved([{ ...draft, name: draft.name.trim(), sessions, block }]));
            onClose();
          }}
        >
          {m.common.save}
        </button>
      }
    >
      <label className="field">
        <span>{m.programmes.name}</span>
        <input
          className="textInput"
          value={draft.name}
          maxLength={60}
          onChange={(event) => update({ name: event.target.value })}
        />
      </label>
      <div className="list">
        <NumberField
          label={m.programmes.weeks}
          kind="integer"
          value={draft.weeks}
          onChange={(value) => update({ weeks: Math.min(MAX_WEEKS, Math.max(1, value ?? 1)) })}
        />
        <NumberField
          label={m.programmes.step}
          kind="decimal"
          value={draft.step}
          onChange={(value) => update({ step: Math.min(MAX_STEP, value ?? 0) })}
        />
      </div>
      <BlockEditor block={draft.block} weeks={draft.weeks} onChange={(block) => update({ block })} />
      <h3 className="listTitle">{m.programmes.week}</h3>
      {sessions.length === 0 && <p className="empty">{m.programmes.noSessions}</p>}
      <ol className="list">
        {sessions.map((id, index) => (
          <li key={`${id}-${index}`}>
            <button
              type="button"
              className="row"
              aria-label={m.programmes.removeSession(index + 1)}
              onClick={() => update({ sessions: sessions.filter((_, position) => position !== index) })}
            >
              <span className="row__text">
                {index + 1}. {templates.find((template) => template.id === id)!.name}
              </span>
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ol>
      <h3 className="listTitle">{m.programmes.addSession}</h3>
      {templates.length === 0 && <p className="empty">{m.start.noTemplates}</p>}
      <div className="chips">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            className="chip"
            onClick={() => update({ sessions: [...sessions, template.id] })}
          >
            <Icon name="plus" /> {template.name}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
