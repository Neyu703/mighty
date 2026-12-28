import { useState } from "react";
import { AWAY_REASONS, isRange, withAway, type Away } from "../../core/away";
import { newId } from "../../core/ids";
import { dayKey } from "../../core/calendar";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { Prompt } from "../../ui/components/Prompt";

interface AwayDialogProps {
  /** The entry to change; without one a new entry is written. */
  entry?: Away | undefined;
  onClose: () => void;
}

/** Why and how long there is no training; also ahead of time, for a holiday. */
export function AwayDialog({ entry, onClose }: AwayDialogProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const list = useAppSelector((state) => state.settings.away);
  const [draft, setDraft] = useState<Away>(() => {
    const today = dayKey(Date.now());
    return entry ?? { id: newId(), reason: "sick", from: today, to: today };
  });
  const save = (away: Away[]) => {
    dispatch(settingsSlice.actions.settingsChanged({ away }));
    onClose();
  };
  const filled = draft.from !== "" && draft.to !== "";
  const valid = isRange(draft.from, draft.to);

  return (
    <Prompt title={entry ? m.away.edit : m.away.add} body={m.away.hint} onClose={onClose}>
      <div className="chips chips--center" role="radiogroup" aria-label={m.away.reason}>
        {AWAY_REASONS.map((reason) => (
          <button
            key={reason}
            type="button"
            role="radio"
            className="chip"
            aria-checked={draft.reason === reason}
            onClick={() => setDraft({ ...draft, reason })}
          >
            {m.away.reasons[reason]}
          </button>
        ))}
      </div>
      <label className="timeField">
        <span>{m.away.from}</span>
        <input
          type="date"
          className="textInput"
          value={draft.from}
          onChange={({ target: { value: from } }) =>
            // A later start takes the end along
            setDraft({ ...draft, from, to: draft.to < from ? from : draft.to })
          }
        />
      </label>
      <label className="timeField">
        <span>{m.away.to}</span>
        <input
          type="date"
          className="textInput"
          min={draft.from}
          value={draft.to}
          onChange={(event) => setDraft({ ...draft, to: event.target.value })}
        />
      </label>
      {filled && !valid && (
        <p className="exercise__warning" role="alert">
          {m.away.invalid}
        </p>
      )}
      <button
        type="button"
        className="button button--primary"
        disabled={!valid}
        onClick={() => save(withAway(list, draft))}
      >
        {m.common.save}
      </button>
      {entry && (
        <button
          type="button"
          className="button button--danger"
          onClick={() => save(list.filter(({ id }) => id !== entry.id))}
        >
          {m.common.delete}
        </button>
      )}
      <button type="button" className="button" onClick={onClose}>
        {m.common.cancel}
      </button>
    </Prompt>
  );
}
