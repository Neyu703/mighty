import { useState } from "react";
import { generatePlan, type PlanRequest } from "../../core/generator";
import { allowedExercises } from "../../core/limits";
import { DAYS_PER_WEEK, DEFAULT_EQUIPMENT, GENERATOR_EQUIPMENT, GOALS } from "../../data/generator";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises } from "../../store/selectors";
import { programmesSlice, templatesSlice } from "../../store/slices";
import { targetOf } from "../../settings/insights";
import { Sheet } from "../../ui/components/Sheet";
import { slidingPill } from "../../shared/ui/slidingPill";

/** Asks for goal, days and equipment; the defaults make "Create" one tap. */
export function GeneratorSheet({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const exercises = useAppSelector(selectExercises);
  const { favouriteExercises, hiddenExercises, setTargets, excludedExercises, excludedMuscles } = useAppSelector(
    (state) => state.settings,
  );
  const [request, setRequest] = useState<PlanRequest>({ goal: "muscle", days: 3, equipment: DEFAULT_EQUIPMENT });
  const update = (changes: Partial<PlanRequest>) => setRequest((current) => ({ ...current, ...changes }));
  const plan = generatePlan(
    request,
    {
      exercises: allowedExercises(exercises, { excludedExercises, excludedMuscles }),
      favourites: favouriteExercises,
      hidden: hiddenExercises,
      weeklySets: (muscle) => (excludedMuscles.includes(muscle) ? 0 : targetOf(setTargets, muscle)[0]),
    },
    m.generator.planName(m.generator.goals[request.goal], request.days),
  );

  return (
    <Sheet
      title={m.generator.title}
      onClose={onClose}
      action={
        <button
          type="button"
          className="button button--primary button--small"
          disabled={plan.templates.length === 0}
          onClick={() => {
            dispatch(templatesSlice.actions.saved(plan.templates));
            dispatch(programmesSlice.actions.saved([plan.programme]));
            onClose();
          }}
        >
          {m.generator.create}
        </button>
      }
    >
      <div className="field">
        <span>{m.generator.goal}</span>
        <span className="segmented segmented--fill" role="radiogroup" ref={slidingPill} aria-label={m.generator.goal}>
          {GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              role="radio"
              aria-checked={request.goal === goal}
              onClick={() => update({ goal })}
            >
              {m.generator.goals[goal]}
            </button>
          ))}
        </span>
      </div>
      <div className="field">
        <span>{m.generator.days}</span>
        <span className="segmented segmented--fill" role="radiogroup" ref={slidingPill} aria-label={m.generator.days}>
          {DAYS_PER_WEEK.map((days) => (
            <button
              key={days}
              type="button"
              role="radio"
              aria-checked={request.days === days}
              onClick={() => update({ days })}
            >
              {days}
            </button>
          ))}
        </span>
      </div>
      <h3 className="listTitle">{m.generator.equipment}</h3>
      <div className="chips">
        {GENERATOR_EQUIPMENT.map((item) => {
          const chosen = request.equipment.includes(item);
          return (
            <button
              key={item}
              type="button"
              className="chip"
              aria-pressed={chosen}
              onClick={() =>
                update({
                  equipment: chosen
                    ? request.equipment.filter((other) => other !== item)
                    : [...request.equipment, item],
                })
              }
            >
              {m.equipment[item]}
            </button>
          );
        })}
      </div>
      <p className="hint" role="status">
        {plan.templates.length === 0
          ? m.generator.nothing
          : plan.missing.length > 0
            ? m.generator.missing(plan.missing.map((muscle) => m.muscles[muscle]).join(", "))
            : m.generator.shape(plan.templates.length, plan.programme.weeks)}
      </p>
    </Sheet>
  );
}
