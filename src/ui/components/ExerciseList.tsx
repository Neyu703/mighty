import { useState } from "react";
import { EQUIPMENT, MUSCLES, type Equipment, type Muscle } from "../../data/muscles";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectUsage } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { Icon } from "./Icon";

const FREQUENT = 8;

interface ExerciseListProps {
  /** Selected ids when picking; absent when browsing. */
  selected?: string[];
  onPick: (exercise: Exercise) => void;
}

/** Every exercise with search and filters; each word of the query has to appear in the name. */
export function ExerciseList({ selected, onPick }: ExerciseListProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const exercises = useAppSelector(selectExercises);
  const usage = useAppSelector(selectUsage);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "">("");
  const [equipment, setEquipment] = useState<Equipment | "">("");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = exercises.filter(
    (exercise) =>
      words.every((word) => exercise.name.toLowerCase().includes(word)) &&
      (muscle === "" || exercise.primary.includes(muscle) || exercise.secondary.includes(muscle)) &&
      (equipment === "" || exercise.equipment === equipment),
  );
  const unfiltered = words.length === 0 && muscle === "" && equipment === "";
  const frequent = unfiltered
    ? found
        .filter((exercise) => usage.has(exercise.id))
        .sort((first, second) => usage.get(second.id)! - usage.get(first.id)!)
        .slice(0, FREQUENT)
    : [];
  const exactName = found.some((exercise) => exercise.name.toLowerCase() === query.trim().toLowerCase());

  const rows = (list: Exercise[]) => (
    <ul className="list">
      {list.map((exercise) => (
        <li key={exercise.id}>
          <button
            type="button"
            className="row"
            aria-pressed={selected ? selected.includes(exercise.id) : undefined}
            onClick={() => onPick(exercise)}
          >
            <span className="row__text">
              <span>{exercise.name}</span>
              <small>
                {[...exercise.primary.map((item) => m.muscles[item]), m.equipment[exercise.equipment]].join(" · ")}
              </small>
            </span>
            <Icon name={selected ? (selected.includes(exercise.id) ? "check" : "plus") : "chevron"} />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="filters">
        <input
          type="search"
          className="textInput"
          aria-label={m.exercises.searchPlaceholder}
          placeholder={m.exercises.searchPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="filters__pair">
          <select
            aria-label={m.exercises.muscle}
            value={muscle}
            onChange={(event) => setMuscle(event.target.value as Muscle | "")}
          >
            <option value="">{m.exercises.allMuscles}</option>
            {MUSCLES.map((item) => (
              <option key={item} value={item}>
                {m.muscles[item]}
              </option>
            ))}
          </select>
          <select
            aria-label={m.exercises.equipment}
            value={equipment}
            onChange={(event) => setEquipment(event.target.value as Equipment | "")}
          >
            <option value="">{m.exercises.allEquipment}</option>
            {EQUIPMENT.map((item) => (
              <option key={item} value={item}>
                {m.equipment[item]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {frequent.length > 0 && (
        <>
          <h3 className="listTitle">{m.exercises.frequent}</h3>
          {rows(frequent)}
          <h3 className="listTitle">{m.exercises.all}</h3>
        </>
      )}
      {found.length > 0 ? rows(found) : <p className="empty">{m.exercises.noMatch}</p>}
      {!exactName && (
        <button
          type="button"
          className="button button--quiet"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ form: { id: null, name: query.trim() } }))}
        >
          <Icon name="plus" /> {query.trim() ? m.exercises.createNamed(query.trim()) : m.exercises.create}
        </button>
      )}
    </>
  );
}
