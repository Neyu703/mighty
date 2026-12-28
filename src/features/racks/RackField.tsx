import { useState } from "react";
import { rackKey } from "../../core/racks";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectUnitOf } from "../../store/selectors";
import { RackPrompt } from "./RackPrompt";

/** The weights of one machine, or of all dumbbells; renders nothing for exercises that need no list. */
export function RackField({ exercise }: { exercise: Exercise }) {
  const m = useMessages();
  const racks = useAppSelector((state) => state.settings.racks);
  const unit = useAppSelector(selectUnitOf)(exercise.id);
  const [open, setOpen] = useState(false);
  const id = rackKey(exercise);
  if (id === null) {
    return null;
  }
  const rack = racks[id] ?? racks[exercise.equipment];
  const text = rack ? m.racks.count(rack.weights.length) : m.racks.any;
  return (
    <>
      <div className="field">
        <span>{m.racks.title}</span>
        <button
          type="button"
          className="pickerButton"
          aria-label={`${m.racks.title}: ${text}`}
          onClick={() => setOpen(true)}
        >
          {text}
        </button>
      </div>
      {open && (
        <RackPrompt
          id={id}
          name={id === exercise.id ? exercise.name : m.equipment[exercise.equipment]}
          unit={unit}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
