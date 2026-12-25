import { deloadWeeks } from "../../core/deload";
import { limitOf } from "../../core/limits";
import { mondayOf } from "../../core/insights";
import { loadingFor } from "../../core/plates";
import { suggest, valuesFor, type Suggestion } from "../../core/suggest";
import { previousSets, sessionsOf } from "../../core/stats";
import { repTarget } from "../../core/targets";
import type { EntryTargets, Exercise, SetEntry, WeightUnit } from "../../core/types";
import { formatClock, fromKg, inUnit } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectWorkouts, selectUnitOf } from "../../store/selectors";
import { Icon } from "../../ui/components/Icon";
import { type Settings } from "../../core/settings";

interface SuggestionBoxProps {
  exercise: Exercise;
  sets: SetEntry[];
  targets: EntryTargets;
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
    case "deload":
      return m.editor.deload(reason.weeks);
    case "linear":
    case "repeat":
      return m.editor[reason.kind](reason.reps);
    case "easy":
      return m.editor.easy(reason.repsLeft);
    case "hard":
      return m.editor.hard;
    case "plateau":
      return m.editor.plateau(reason.sessions);
    default:
      return m.editor[reason.kind](reason.sets, reason.reps);
  }
}

/** What to aim for in the open sets, with the reason; one tap fills them in. */
export function SuggestionBox({ exercise, sets, targets, onApply }: SuggestionBoxProps) {
  const m = useMessages();
  const format = useFormat();
  const {
    unit: appUnit,
    suggestions,
    steps: ownSteps,
    repMin,
    repMax,
    bars: ownBars,
    platesOff,
    deloadEvery,
    scheme,
    schemes,
    excludedExercises,
    excludedMuscles,
  } = useAppSelector((state) => state.settings);
  const unit = useAppSelector(selectUnitOf)(exercise.id);
  const steps: Settings["steps"] = inUnit(ownSteps, unit, appUnit);
  const bars: Settings["bars"] = inUnit(ownBars, unit, appUnit);
  const workouts = useAppSelector(selectWorkouts);
  // The weights of a block deload come with the template
  const blockDeload = useAppSelector((state) => state.editor.workout?.programme?.target?.deload);
  const openSets = sets.filter((set) => !set.done && set.type === "normal");
  const history = sessionsOf(workouts, exercise.id);
  const now = Date.now();
  const light = deloadWeeks(
    workouts.map((workout) => workout.startedAt),
    deloadEvery,
    now,
  );
  // Light weeks are no basis for what comes next
  const eased = new Set(workouts.filter((workout) => workout.programme?.target?.deload).map((workout) => workout.id));
  const normal = history.filter(
    (session) => !light.has(mondayOf(session.startedAt, 0)) && !eased.has(session.workoutId),
  );
  const deload = light.has(mondayOf(now, 0)) ? deloadEvery : 0;
  const range: [number, number] | undefined = repMin > 0 && repMax >= repMin ? [repMin, repMax] : undefined;
  const loading = loadingFor(exercise.equipment, unit, bars, platesOff);
  const suggestion =
    suggestions && !blockDeload && openSets.length > 0 && !limitOf(exercise, { excludedExercises, excludedMuscles })
      ? suggest({
          exercise,
          scheme: schemes[exercise.id] ?? scheme,
          history: normal,
          unit,
          now,
          steps,
          range,
          loading,
          deload,
          targetRange: repTarget(targets) ?? undefined,
          targetRpe: targets.targetRpe ?? undefined,
        })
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
          {m.editor.suggestion}: {format.decimals(targetText(suggestion, unit))}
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
