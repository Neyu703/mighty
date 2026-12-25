import { useState } from "react";
import { EQUIPMENT, MUSCLES, type Equipment, type Muscle } from "../../data/muscles";
import { alternativesTo } from "../../core/alternatives";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectRecent } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { ChoiceField } from "./ChoiceField";
import { Icon } from "./Icon";

const FREQUENT = 8;

interface ExerciseListProps {
  /** Selected ids when picking; absent when browsing. */
  selected?: string[];
  /** Exercise being replaced; its closest alternatives are listed first. */
  similarTo?: Exercise;
  onPick: (exercise: Exercise) => void;
  /** Limits the list to what can be picked here. */
  only?: (exercise: Exercise) => boolean;
}

/** Every exercise with search and filters; each word of the query has to appear in the name. */
export function ExerciseList({ selected, similarTo, onPick, only }: ExerciseListProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const all = useAppSelector(selectExercises);
  const exercises = only ? all.filter(only) : all;
  const recent = useAppSelector(selectRecent);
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
  const similar = unfiltered && similarTo ? alternativesTo(similarTo, exercises, recent) : [];
  const latest =
    unfiltered && !similarTo
      ? recent.flatMap((id) => found.filter((exercise) => exercise.id === id)).slice(0, FREQUENT)
      : [];
  const top = similar.length > 0 ? similar : latest;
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
          <ChoiceField
            stacked
            label={m.exercises.muscle}
            value={muscle}
            options={[
              { value: "", label: m.exercises.allMuscles },
              ...MUSCLES.map((value) => ({ value, label: m.muscles[value] })),
            ]}
            onChange={(value) => setMuscle(value as Muscle | "")}
          />
          <ChoiceField
            stacked
            label={m.exercises.equipment}
            value={equipment}
            options={[
              { value: "", label: m.exercises.allEquipment },
              ...EQUIPMENT.map((value) => ({ value, label: m.equipment[value] })),
            ]}
            onChange={(value) => setEquipment(value as Equipment | "")}
          />
        </div>
      </div>
      {top.length > 0 && (
        <>
          <h3 className="listTitle">{similar.length > 0 ? m.exercises.similar : m.exercises.recent}</h3>
          {rows(top)}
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
