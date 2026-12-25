import { useState } from "react";
import { useMessages } from "../../i18n";
import { PINNED_NOTE_LENGTH } from "../../settings/general";
import { Icon } from "../../shared/ui/Icon";
import { Prompt } from "../../shared/ui/Prompt";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import "./pinnedNote.scss";

interface PinnedNoteProps {
  exerciseId: string;
  onEdit: () => void;
}

/** The note that belongs to the exercise itself; nothing while there is none. */
export function PinnedNote({ exerciseId, onEdit }: PinnedNoteProps) {
  const m = useMessages();
  const note = useAppSelector((state) => state.settings.pinnedNotes[exerciseId]);
  if (!note) {
    return null;
  }
  return (
    <button type="button" className="pinnedNote" aria-label={`${m.editor.pinnedNote}: ${note}`} onClick={onEdit}>
      <Icon name="pin" />
      <span className="pinnedNote__text">{note}</span>
    </button>
  );
}

interface PinnedNoteDialogProps {
  exerciseId: string;
  name: string;
  onClose: () => void;
}

export function PinnedNoteDialog({ exerciseId, name, onClose }: PinnedNoteDialogProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const notes = useAppSelector((state) => state.settings.pinnedNotes);
  const [draft, setDraft] = useState(notes[exerciseId] ?? "");

  const save = () => {
    const { [exerciseId]: _old, ...others } = notes;
    const note = draft.trim();
    dispatch(settingsSlice.actions.settingsChanged({ pinnedNotes: note ? { ...others, [exerciseId]: note } : others }));
    onClose();
  };

  return (
    <Prompt title={m.editor.pinnedNote} body={name} onClose={onClose}>
      <textarea
        autoFocus
        className="textInput"
        rows={3}
        maxLength={PINNED_NOTE_LENGTH}
        aria-label={m.editor.pinnedNote}
        placeholder={m.editor.pinnedHint}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="button" className="button button--primary" onClick={save}>
        {m.common.done}
      </button>
      <button type="button" className="button" onClick={onClose}>
        {m.common.cancel}
      </button>
    </Prompt>
  );
}
