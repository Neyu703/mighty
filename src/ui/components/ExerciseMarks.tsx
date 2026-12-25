import { toggledId } from "../../core/favourites";
import { withUnit } from "../../core/units";
import { CATALOGUE } from "../../data/catalogue";
import { CARDIO_FIELDS, MEASUREMENTS, type CardioField } from "../../data/measurements";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { Icon } from "./Icon";

/** Favourite for every exercise, hiding for the built-in ones. */
export function ExerciseMarks({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const favourites = useAppSelector((state) => state.settings.favouriteExercises);
  const hidden = useAppSelector((state) => state.settings.hiddenExercises);
  const excluded = useAppSelector((state) => state.settings.excludedExercises);
  const perHand = useAppSelector((state) => state.settings.perHandExercises);
  const cardio = useAppSelector((state) => state.settings.cardioFields);
  const appUnit = useAppSelector((state) => state.settings.unit);
  const overrides = useAppSelector((state) => state.settings.exerciseUnits);
  const measurement = useAppSelector((state) => selectExerciseMap(state).get(exerciseId)?.measurement);
  const isPerHand = perHand.includes(exerciseId);
  const isFavourite = favourites.includes(exerciseId);
  const isExcluded = excluded.includes(exerciseId);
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
      <button
        type="button"
        className={`button${isExcluded ? " button--primary" : ""}`}
        aria-pressed={isExcluded}
        onClick={() =>
          dispatch(settingsSlice.actions.settingsChanged({ excludedExercises: toggledId(excluded, exerciseId) }))
        }
      >
        {m.exercises.hurts}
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
      {measurement && MEASUREMENTS[measurement].countsVolume && (
        <button
          type="button"
          className={`button${isPerHand ? " button--primary" : ""}`}
          aria-pressed={isPerHand}
          onClick={() =>
            dispatch(settingsSlice.actions.settingsChanged({ perHandExercises: toggledId(perHand, exerciseId) }))
          }
        >
          {m.exercises.perHand}
        </button>
      )}
      {measurement && MEASUREMENTS[measurement].fields.some((field) => field === "weight") && (
        <div className="chips exerciseMarks__unit" role="radiogroup" aria-label={m.settings.unitTitle}>
          <span className="hint">{m.settings.unitTitle}</span>
          {(["kg", "lb"] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              role="radio"
              className="chip"
              aria-checked={(overrides[exerciseId] ?? appUnit) === unit}
              onClick={() =>
                dispatch(
                  settingsSlice.actions.settingsChanged({
                    exerciseUnits: withUnit(overrides, exerciseId, unit, appUnit),
                  }),
                )
              }
            >
              {unit}
            </button>
          ))}
        </div>
      )}
      {measurement === "distanceDuration" && (
        <div className="chips exerciseMarks__unit" role="group" aria-label={m.exercises.cardioFields}>
          <span className="hint">{m.exercises.cardioFields}</span>
          {CARDIO_FIELDS.map((field) => {
            const own = cardio[exerciseId] ?? [];
            return (
              <button
                key={field}
                type="button"
                className="chip"
                aria-pressed={own.includes(field)}
                onClick={() =>
                  dispatch(
                    settingsSlice.actions.settingsChanged({
                      cardioFields: { ...cardio, [exerciseId]: toggledId(own, field) as CardioField[] },
                    }),
                  )
                }
              >
                {m.fields[field]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
