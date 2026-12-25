import { useState } from "react";
import { addGym, GYM_NAME_LENGTH, gymsOf, removeGym, renameGym, switchGym, type GymSettings } from "../../core/gyms";
import { newId } from "../../core/ids";
import { useMessages } from "../../i18n";
import { Prompt } from "../../shared/ui/Prompt";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import "./gyms.scss";

/** Picks the gym you are in, and adds, renames or removes profiles. */
export function GymPrompt({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(false);
  const gyms = gymsOf(settings);
  const active = gyms.find((gym) => gym.id === settings.gymId);
  const typed = name.trim();
  const change = (changes: Partial<GymSettings>) => {
    dispatch(settingsSlice.actions.settingsChanged(changes));
    setConfirming(false);
  };

  return (
    <Prompt title={m.gyms.title} body={m.gyms.hint} onClose={onClose}>
      {gyms.length > 0 && (
        <div className="chips" role="radiogroup" aria-label={m.gyms.title}>
          {gyms.map((gym) => (
            <button
              key={gym.id}
              type="button"
              role="radio"
              aria-checked={gym.id === settings.gymId}
              className="chip"
              onClick={() => change(switchGym(settings, gym.id))}
            >
              {gym.name}
            </button>
          ))}
        </div>
      )}
      <form
        className="gymForm"
        onSubmit={(event) => {
          event.preventDefault();
          if (typed) {
            change(addGym(settings, { id: newId(), name: typed }, { id: newId(), name: m.gyms.first }));
            setName("");
          }
        }}
      >
        <input
          className="textInput"
          aria-label={m.gyms.name}
          placeholder={m.gyms.name}
          maxLength={GYM_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="button button--small" disabled={!typed}>
          {m.common.add}
        </button>
      </form>
      {active && (
        <div className="gymForm__actions">
          <button
            type="button"
            className="button button--quiet button--small"
            disabled={!typed}
            onClick={() => {
              change(renameGym(settings, active.id, typed));
              setName("");
            }}
          >
            {m.gyms.rename(active.name)}
          </button>
          <button
            type="button"
            className="button button--danger button--small"
            onClick={() => (confirming ? change(removeGym(settings, active.id)) : setConfirming(true))}
          >
            {confirming ? m.gyms.confirmRemove : m.gyms.remove(active.name)}
          </button>
        </div>
      )}
      <button type="button" className="button button--primary" onClick={onClose}>
        {m.common.done}
      </button>
    </Prompt>
  );
}
