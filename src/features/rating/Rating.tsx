import { useState } from "react";
import { knownTags, rated, ratingOf, SCORES, TAG_LENGTH, toggledTag } from "../../core/rating";
import type { SessionRating, Workout } from "../../core/types";
import { useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { historySlice } from "../../store/slices";
import "./rating.scss";

/** Optional scores and tags of a finished workout; folded away until it is wanted. */
export function Rating({ workout }: { workout: Workout }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(selectWorkouts);
  const [tag, setTag] = useState("");
  const rating = ratingOf(workout);
  const save = (changes: Partial<SessionRating>) => dispatch(historySlice.actions.saved([rated(workout, changes)]));

  const score = (field: "effort" | "energy") => (
    <fieldset className="fieldset">
      <legend>{m.rating[field]}</legend>
      <div className="rating__scores">
        {SCORES.map((value) => (
          <button
            key={value}
            type="button"
            className="chip"
            aria-pressed={rating[field] === value}
            onClick={() => save({ [field]: rating[field] === value ? null : value })}
          >
            {value}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <details className="card foldCard rating" open={workout.rating !== undefined}>
      <summary>
        {m.rating.title}
        <Icon name="chevron" />
      </summary>
      {score("effort")}
      {score("energy")}
      <div className="chips">
        {knownTags(m.rating.suggestions, workouts).map((known) => (
          <button
            key={known}
            type="button"
            className="chip"
            aria-pressed={rating.tags.some((item) => item.toLowerCase() === known.toLowerCase())}
            onClick={() => save({ tags: toggledTag(rating.tags, known) })}
          >
            {known}
          </button>
        ))}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (tag.trim() && !rating.tags.some((item) => item.toLowerCase() === tag.trim().toLowerCase())) {
            save({ tags: toggledTag(rating.tags, tag) });
          }
          setTag("");
        }}
      >
        <input
          className="textInput"
          aria-label={m.rating.addTag}
          placeholder={m.rating.addTag}
          enterKeyHint="done"
          maxLength={TAG_LENGTH}
          value={tag}
          onChange={(event) => setTag(event.target.value)}
        />
      </form>
    </details>
  );
}
