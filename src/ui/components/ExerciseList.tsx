import { ExerciseThumb } from "../../features/exercisePhoto/ExercisePhoto";
import { matchesName } from "../../core/exerciseNames";
import { useState } from "react";
import { EQUIPMENT, MUSCLES, type Equipment, type Muscle } from "../../data/muscles";
import { alternativesTo } from "../../core/alternatives";
import { limitOf } from "../../core/limits";
import { listedExercises } from "../../core/favourites";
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
  /** Listed first of all, e.g. what was chosen before. */
  first?: { title: string; ids: string[] };
  /** Exercise being replaced; its closest alternatives are listed first. */
  similarTo?: Exercise;
  onPick: (exercise: Exercise) => void;
  /** Limits the list to what can be picked here. */
  only?: (exercise: Exercise) => boolean;
}

/** Every exercise with search and filters; each word of the query has to appear in the name. */
export function ExerciseList({ selected, first, similarTo, onPick, only }: ExerciseListProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const all = useAppSelector(selectExercises);
  const exercises = only ? all.filter(only) : all;
  const recent = useAppSelector(selectRecent);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "">("");
  const [equipment, setEquipment] = useState<Equipment | "">("");
  const [withHidden, setWithHidden] = useState(false);
  const favouriteIds = useAppSelector((state) => state.settings.favouriteExercises);
  const hiddenIds = useAppSelector((state) => state.settings.hiddenExercises);
  const excludedExercises = useAppSelector((state) => state.settings.excludedExercises);
  const excludedMuscles = useAppSelector((state) => state.settings.excludedMuscles);
  const limits = { excludedExercises, excludedMuscles };

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = exercises.filter(
    (exercise) =>
      matchesName(exercise, words) &&
      (muscle === "" || exercise.primary.includes(muscle) || exercise.secondary.includes(muscle)) &&
      (equipment === "" || exercise.equipment === equipment),
  );
  // Searching finds hidden ones too, so nothing is ever out of reach
  const listed = listedExercises(matching, favouriteIds, hiddenIds, withHidden || words.length > 0);
  const found = [...listed.favourites, ...listed.others];
  const unfiltered = words.length === 0 && muscle === "" && equipment === "";
  const similar = unfiltered && similarTo ? alternativesTo(similarTo, found, recent, limits) : [];
  const leading = unfiltered && first ? first.ids.flatMap((id) => exercises.find((item) => item.id === id) ?? []) : [];
  const starred = unfiltered && !similarTo ? listed.favourites : [];
  const latest =
    unfiltered && !similarTo
      ? recent.flatMap((id) => listed.others.filter((exercise) => exercise.id === id)).slice(0, FREQUENT)
      : [];
  const main = starred.length > 0 ? listed.others : found;
  const hiddenCount = matching.filter((exercise) => hiddenIds.includes(exercise.id)).length;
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
            <ExerciseThumb exerciseId={exercise.id} />
            <span className="row__text">
              <span>
                {exercise.name}
                {favouriteIds.includes(exercise.id) && <Icon name="star" />}
              </span>
              <small>
                {[
                  ...exercise.primary.map((item) => m.muscles[item]),
                  m.equipment[exercise.equipment],
                  ...(hiddenIds.includes(exercise.id) ? [m.exercises.hiddenMark] : []),
                  ...(limitOf(exercise, limits) ? [m.exercises.offLimitsMark] : []),
                ].join(" · ")}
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
      {first && leading.length > 0 && (
        <>
          <h3 className="listTitle">{first.title}</h3>
          {rows(leading)}
        </>
      )}
      {starred.length > 0 && (
        <>
          <h3 className="listTitle">{m.exercises.favourites}</h3>
          {rows(starred)}
        </>
      )}
      {similar.length + latest.length > 0 && (
        <>
          <h3 className="listTitle">{similar.length > 0 ? m.exercises.similar : m.exercises.recent}</h3>
          {rows(similar.length > 0 ? similar : latest)}
        </>
      )}
      {(starred.length > 0 || similar.length + latest.length > 0) && <h3 className="listTitle">{m.exercises.all}</h3>}
      {found.length > 0 ? rows(main) : <p className="empty">{m.exercises.noMatch}</p>}
      {words.length === 0 && hiddenCount > 0 && (
        <button type="button" className="button button--quiet" onClick={() => setWithHidden(!withHidden)}>
          {withHidden ? m.exercises.leaveOutHidden : m.exercises.showHidden(hiddenCount)}
        </button>
      )}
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
