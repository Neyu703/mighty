import { useState } from "react";
import { readWeights, withRack } from "../../core/racks";
import type { WeightUnit } from "../../core/types";
import { useFormat, useMessages } from "../../i18n";
import { Prompt } from "../../shared/ui/Prompt";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";

interface RackPromptProps {
  /** Equipment or exercise id. */
  id: string;
  name: string;
  /** Unit of a new list. */
  unit: WeightUnit;
  onClose: () => void;
}

/** Types or pastes the weights that exist, and shows what was understood before saving. */
export function RackPrompt({ id, name, unit, onClose }: RackPromptProps) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const racks = useAppSelector((state) => state.settings.racks);
  const rack = racks[id];
  const [text, setText] = useState(() => format.decimals((rack?.weights ?? []).join("; ")));
  const { weights, unknown } = readWeights(text);
  const shownUnit = rack?.unit ?? unit;
  const save = (list: number[]) => {
    dispatch(settingsSlice.actions.settingsChanged({ racks: withRack(racks, id, { unit: shownUnit, weights: list }) }));
    onClose();
  };

  return (
    <Prompt title={m.racks.of(name)} body={m.racks.hint} onClose={onClose}>
      <textarea
        className="textInput"
        rows={3}
        autoFocus
        autoCapitalize="off"
        spellCheck={false}
        aria-label={`${m.racks.of(name)} (${shownUnit})`}
        aria-describedby="rack-help"
        placeholder={shownUnit}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p id="rack-help" className="hint">
        {m.racks.examples}
      </p>
      <p className="hint" role="status">
        {weights.length > 0 &&
          `${m.racks.count(weights.length)}: ${format.decimals(weights.join("\u00a0· "))} ${shownUnit}`}
      </p>
      {unknown.length > 0 && (
        <p className="exercise__warning" role="alert">
          {m.racks.unknown(unknown.join(" "))}
        </p>
      )}
      <button
        type="button"
        className="button button--primary"
        disabled={weights.length === 0 || unknown.length > 0}
        onClick={() => save(weights)}
      >
        {m.racks.save}
      </button>
      {rack && (
        <button type="button" className="button button--danger" onClick={() => save([])}>
          {m.racks.clear}
        </button>
      )}
      <button type="button" className="button" onClick={onClose}>
        {m.common.cancel}
      </button>
    </Prompt>
  );
}
