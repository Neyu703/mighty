import { useState } from "react";
import { trainedMuscles } from "../../core/suggest/volume";
import type { Workout } from "../../core/types";
import { ANSWERS, FEEDBACK_QUESTIONS, type Answer, type FeedbackQuestion } from "../../data/feedback";
import type { Muscle } from "../../data/muscles";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { historySlice } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";

/** Optional questions after a workout, one muscle at a time. */
export function FeedbackCard({ workout }: { workout: Workout }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const asked = useAppSelector((state) => state.settings.volumeFeedback);
  const exercises = useAppSelector(selectExerciseMap);
  const [open, setOpen] = useState<Muscle | null>(null);
  const muscles = trainedMuscles(workout.exercises, (id) => exercises.get(id));
  if (!asked || muscles.length === 0) {
    return null;
  }
  const answer = (muscle: Muscle, question: FeedbackQuestion, value: Answer) => {
    const before = workout.feedback?.[muscle] ?? {};
    // A second tap takes the answer back
    const next = { ...before, [question]: before[question] === value ? undefined : value };
    dispatch(historySlice.actions.saved([{ ...workout, feedback: { ...workout.feedback, [muscle]: next } }]));
  };

  return (
    <section className="card feedback">
      <h3 className="card__title">{m.feedback.title}</h3>
      <p className="hint">{m.feedback.why}</p>
      {muscles.map((muscle) => {
        const given = Object.values(workout.feedback?.[muscle] ?? {}).filter((value) => value !== undefined).length;
        return (
          <div key={muscle} className="feedback__muscle">
            <button
              type="button"
              className="feedback__head"
              aria-expanded={open === muscle}
              onClick={() => setOpen(open === muscle ? null : muscle)}
            >
              <span>{m.muscles[muscle]}</span>
              {given === FEEDBACK_QUESTIONS.length ? <Icon name="check" /> : <Icon name="down" />}
            </button>
            {open === muscle &&
              FEEDBACK_QUESTIONS.map((question) => (
                <div key={question} className="chips" role="radiogroup" aria-label={m.feedback[question].question}>
                  <span className="hint feedback__question">{m.feedback[question].question}</span>
                  {ANSWERS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      className="chip"
                      aria-checked={workout.feedback?.[muscle]?.[question] === value}
                      onClick={() => answer(muscle, question, value)}
                    >
                      {m.feedback[question].answers[value]}
                    </button>
                  ))}
                </div>
              ))}
          </div>
        );
      })}
    </section>
  );
}
