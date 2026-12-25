import { useState } from "react";
import type { Template, WorkoutExercise } from "../../core/types";
import { estimatedSeconds, trimToTime, type Cut } from "../../core/trim";
import { restOf } from "../../core/workout";
import { TRIM } from "../../data/trim";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";

interface ShortOnTimeProps {
  template: Template;
  /** Starts a workout with these exercises; the template itself stays as it is. */
  onStart: (exercises: WorkoutExercise[]) => void;
}

/** Offers a shorter version of a template for the minutes there are, to take or leave. */
export function ShortOnTime({ template, onStart }: ShortOnTimeProps) {
  const m = useMessages();
  const settings = useAppSelector((state) => state.settings);
  const exercises = useAppSelector(selectExerciseMap);
  const [minutes, setMinutes] = useState<number | null>(null);
  const rest = (entry: WorkoutExercise, set: WorkoutExercise["sets"][number]) =>
    restOf(settings, entry.restSeconds, set);
  const full = Math.round(estimatedSeconds(template.exercises, rest) / 60);
  const choices = TRIM.choices.filter((choice) => choice < full);
  if (choices.length === 0) {
    return null;
  }
  const trimmed = minutes === null ? null : trimToTime(template.exercises, minutes, rest);
  const nameOf = (entryId: string) =>
    exercises.get(template.exercises.find((entry) => entry.id === entryId)!.exerciseId)?.name ?? "?";
  const describe = (cut: Cut) => {
    if (cut.kind === "superset") {
      return m.trim.superset(nameOf(cut.entryIds[0]), nameOf(cut.entryIds[1]));
    }
    return cut.kind === "drop" ? m.trim.drop(nameOf(cut.entryId)) : m.trim.sets(nameOf(cut.entryId), cut.count);
  };

  return (
    <section className="trim">
      <p className="hint">{m.trim.title(full)}</p>
      <div className="chips chips--center" role="radiogroup" aria-label={m.trim.label}>
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            role="radio"
            className="chip"
            aria-checked={minutes === choice}
            onClick={() => setMinutes(minutes === choice ? null : choice)}
          >
            {m.trim.minutes(choice)}
          </button>
        ))}
      </div>
      {trimmed && (
        <>
          <ul className="trim__cuts">
            {trimmed.cuts.map((cut) => (
              <li key={describe(cut)}>{describe(cut)}</li>
            ))}
          </ul>
          {trimmed.seconds > minutes! * 60 && (
            <p className="hint">{m.trim.shortest(Math.round(trimmed.seconds / 60))}</p>
          )}
          <button type="button" className="button button--primary" onClick={() => onStart(trimmed.exercises)}>
            {m.trim.start(Math.round(trimmed.seconds / 60))}
          </button>
        </>
      )}
    </section>
  );
}
