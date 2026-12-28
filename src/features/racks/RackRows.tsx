import { useState } from "react";
import { RACK_EQUIPMENT } from "../../core/racks";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectUnitOf } from "../../store/selectors";
import { Icon } from "../../ui/components/Icon";
import { RackPrompt } from "./RackPrompt";

/** Every list of the active gym: one per kind of equipment, and the machines that have their own. */
export function RackRows() {
  const m = useMessages();
  const racks = useAppSelector((state) => state.settings.racks);
  const appUnit = useAppSelector((state) => state.settings.unit);
  const unitOf = useAppSelector(selectUnitOf);
  const exercises = useAppSelector(selectExerciseMap);
  const [open, setOpen] = useState<string | null>(null);
  const rows = [
    ...RACK_EQUIPMENT.map((equipment) => ({ id: equipment as string, name: m.equipment[equipment], unit: appUnit })),
    ...Object.keys(racks).flatMap((id) => {
      const exercise = exercises.get(id);
      return exercise ? [{ id, name: exercise.name, unit: unitOf(id) }] : [];
    }),
  ];
  const edited = rows.find((row) => row.id === open);
  return (
    <>
      {rows.map(({ id, name }) => (
        <button key={id} type="button" className="row" onClick={() => setOpen(id)}>
          <span className="row__text">{name}</span>
          <span className="hint">{racks[id] ? m.racks.count(racks[id].weights.length) : m.racks.any}</span>
          <Icon name="chevron" />
        </button>
      ))}
      {edited && <RackPrompt {...edited} onClose={() => setOpen(null)} />}
    </>
  );
}
