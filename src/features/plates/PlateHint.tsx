import { useState } from "react";
import { load, loadingFor, plateId, type Loading } from "../../core/plates";
import { previousSets, sessionsOf } from "../../core/stats";
import { fromKg } from "../../core/units";
import { PLATE_SIZES } from "../../data/plates";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { Prompt } from "../../shared/ui/Prompt";
import "./plates.scss";

/**
 * The weight in the field that is being edited and the bar it goes on.
 * @returns null when no weight of a plate loaded exercise is being edited
 */
function useEditedLoad(): { weight: number; loading: Loading } | null {
  const active = useAppSelector((state) => state.ui.field);
  const { unit, bars, platesOff } = useAppSelector((state) => state.settings);
  const entry = useAppSelector((state) =>
    active ? state.editor[active.target]?.exercises.find((item) => item.id === active.entryId) : undefined,
  );
  const exercise = useAppSelector((state) => (entry ? selectExerciseMap(state).get(entry.exerciseId) : undefined));
  const workouts = useAppSelector(selectWorkouts);
  if (active?.field !== "weight" || !entry || !exercise) {
    return null;
  }
  const loading = loadingFor(exercise.equipment, unit, bars, platesOff);
  const position = entry.sets.findIndex((set) => set.id === active.setId);
  // An untouched field shows last time's weight
  const kilograms =
    entry.sets[position]?.weight ??
    previousSets(sessionsOf(workouts, exercise.id)[0], entry.sets)[position]?.weight ??
    null;
  return loading && kilograms !== null ? { weight: fromKg(kilograms, unit), loading } : null;
}

/** One line above the number pad: what to put on each side. A tap shows the bar. */
export function PlateHint() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const { unit, platesOff } = useAppSelector((state) => state.settings);
  const edited = useEditedLoad();
  const [open, setOpen] = useState(false);
  if (!edited) {
    return null;
  }
  const { weight, loading } = edited;
  const { perSide, total } = load(weight, loading);
  const list = perSide.length > 0 ? `${m.plates.perSide}: ${perSide.join(" + ")}` : m.plates.barOnly;
  const off = Math.abs(total - weight) >= 0.01;
  const largest = PLATE_SIZES[unit][0]!;

  return (
    <>
      <button type="button" className="plateHint" onClick={() => setOpen(true)}>
        <span>{list}</span>
        {off && <strong>{m.plates.closest(`${total} ${unit}`)}</strong>}
      </button>
      {open && (
        <Prompt title={`${total} ${unit}`} body={m.plates.bar(`${loading.bar} ${unit}`)} onClose={() => setOpen(false)}>
          <div className="plateBar" role="img" aria-label={list}>
            {perSide.map((size, index) => (
              <span key={index} className="plateBar__plate" style={{ height: `${40 + (60 * size) / largest}%` }}>
                {size}
              </span>
            ))}
          </div>
          <p className="plateBar__title">{m.plates.available}</p>
          <div className="chips chips--center">
            {PLATE_SIZES[unit].map((size) => {
              const id = plateId(unit, size);
              const has = !platesOff.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={has}
                  onClick={() =>
                    dispatch(
                      settingsSlice.actions.settingsChanged({
                        platesOff: has ? [...platesOff, id] : platesOff.filter((item) => item !== id),
                      }),
                    )
                  }
                >
                  {size}
                </button>
              );
            })}
          </div>
          <button type="button" className="button button--primary" onClick={() => setOpen(false)}>
            {m.common.done}
          </button>
        </Prompt>
      )}
    </>
  );
}
