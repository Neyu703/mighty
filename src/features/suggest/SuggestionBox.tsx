import { loadingFor } from "../../core/plates";
import { suggest, valuesFor, type Suggestion } from "../../core/suggest";
import { previousSets, sessionsOf } from "../../core/stats";
import type { Exercise, SetEntry, WeightUnit } from "../../core/types";
import { formatClock, fromKg } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { Icon } from "../../ui/components/Icon";

interface SuggestionBoxProps {
  exercise: Exercise;
  sets: SetEntry[];
  onApply: (set: SetEntry, values: Partial<SetEntry>) => void;
}

function targetText({ weight, reps, seconds }: Suggestion, unit: WeightUnit): string {
  const load = weight === null ? "" : `${fromKg(weight, unit)} ${unit} `;
  return reps === null ? `${load}${formatClock(seconds!)}` : `${load}× ${reps}`;
}

function reasonText({ reason }: Suggestion, m: ReturnType<typeof useMessages>): string {
  switch (reason.kind) {
    case "moreReps":
      return m.editor.moreReps(reason.top);
    case "moreTime":
      return m.editor.moreTime;
    case "afterBreak":
    case "comeback":
      return m.editor[reason.kind](reason.days);
    case "plateau":
      return m.editor.plateau(reason.sessions);
    default:
      return m.editor[reason.kind](reason.sets, reason.reps);
  }
}

/** What to aim for in the open sets, with the reason; one tap fills them in. */
export function SuggestionBox({ exercise, sets, onApply }: SuggestionBoxProps) {
  const m = useMessages();
  const { unit, suggestions, steps, repMin, repMax, bars, platesOff } = useAppSelector((state) => state.settings);
  const workouts = useAppSelector(selectWorkouts);
  const openSets = sets.filter((set) => !set.done && set.type === "normal");
  const history = sessionsOf(workouts, exercise.id);
  const range: [number, number] | undefined = repMin > 0 && repMax >= repMin ? [repMin, repMax] : undefined;
  const loading = loadingFor(exercise.equipment, unit, bars, platesOff);
  const suggestion =
    suggestions && openSets.length > 0
      ? suggest({ exercise, history, unit, now: Date.now(), steps, range, loading })
      : null;
  if (!suggestion) {
    return null;
  }
  const previous = previousSets(history[0], sets);
  const wanted = openSets.map((set) => [set, valuesFor(suggestion, previous[sets.indexOf(set)])] as const);
  const applied = wanted.every(([set, values]) =>
    Object.entries(values).every(([field, value]) => set[field as keyof SetEntry] === value),
  );

  return (
    <div className="suggestion">
      <p>
        <strong>
          {m.editor.suggestion}: {targetText(suggestion, unit)}
        </strong>
        <small>{reasonText(suggestion, m)}</small>
      </p>
      <button
        type="button"
        className="chip"
        aria-pressed={applied}
        onClick={() => wanted.forEach(([set, values]) => onApply(set, values))}
      >
        {applied ? <Icon name="check" /> : m.editor.use}
      </button>
    </div>
  );
}
