import { effortValue } from "../../core/effort";
import type { EntryTargets } from "../../core/types";
import { RPE_VALUES } from "../../data/measurements";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { ChoiceField } from "../../ui/components/ChoiceField";
import { NumberField } from "../../ui/components/NumberDialog";

interface TargetFieldsProps {
  targets: EntryTargets;
  /** Whether the exercise counts reps at all. */
  reps: boolean;
  onChange: (changes: EntryTargets) => void;
}

/** The targets of a routine for one exercise: a rep range and how hard it should be. */
export function TargetFields({ targets, reps, onChange }: TargetFieldsProps) {
  const m = useMessages();
  const scale = useAppSelector((state) => state.settings.effortScale);
  return (
    <>
      {reps &&
        (["minReps", "maxReps"] as const).map((end) => (
          <NumberField
            key={end}
            stacked
            label={m.editor[end]}
            kind="integer"
            value={targets[end] ?? null}
            unset={m.editor.noTarget}
            clearLabel={m.editor.noTarget}
            onChange={(value) => onChange({ [end]: value || null })}
          />
        ))}
      <ChoiceField
        stacked
        label={m.editor.targetEffort(m.editor[scale])}
        value={targets.targetRpe ?? 0}
        options={[
          { value: 0, label: m.editor.noTarget },
          ...RPE_VALUES.map((value) => ({ value, label: String(effortValue(value, scale)) })),
        ]}
        onChange={(rpe) => onChange({ targetRpe: rpe || null })}
      />
    </>
  );
}
