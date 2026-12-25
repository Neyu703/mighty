import { toggledId } from "../../core/favourites";
import { CATALOGUE } from "../../data/catalogue";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { Icon } from "./Icon";

/** Favourite for every exercise, hiding for the built-in ones. */
export function ExerciseMarks({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const favourites = useAppSelector((state) => state.settings.favouriteExercises);
  const hidden = useAppSelector((state) => state.settings.hiddenExercises);
  const isFavourite = favourites.includes(exerciseId);
  const builtIn = CATALOGUE.some((item) => item.id === exerciseId);
  return (
    <div className="exerciseMarks">
      <button
        type="button"
        className={`button${isFavourite ? " button--primary" : ""}`}
        aria-pressed={isFavourite}
        onClick={() =>
          dispatch(settingsSlice.actions.settingsChanged({ favouriteExercises: toggledId(favourites, exerciseId) }))
        }
      >
        <Icon name="star" /> {m.exercises.favourite}
      </button>
      {builtIn && (
        <button
          type="button"
          className="button"
          onClick={() =>
            dispatch(settingsSlice.actions.settingsChanged({ hiddenExercises: toggledId(hidden, exerciseId) }))
          }
        >
          {hidden.includes(exerciseId) ? m.exercises.unhide : m.exercises.hide}
        </button>
      )}
    </div>
  );
}
