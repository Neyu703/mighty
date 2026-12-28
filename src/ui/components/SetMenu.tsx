import { MEASUREMENTS, RPE_VALUES, SET_TYPES } from "../../data/measurements";
import { effortValue } from "../../core/effort";
import { supplyFor } from "../../core/racks";
import { dropWeight } from "../../core/suggest/load";
import type { Exercise, SetEntry } from "../../core/types";
import { inUnit } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectUnitOf } from "../../store/selectors";
import type { Target } from "../../store/slices";
import { ChoiceField } from "./ChoiceField";
import { NumberField } from "./NumberField";
import { Prompt } from "./Prompt";

const MAX_PERCENT = 150;

interface SetMenuProps {
  target: Target;
  exercise: Exercise;
  sets: SetEntry[];
  set: SetEntry;
  anchor: HTMLElement | null;
  onChange: (set: SetEntry, changes: Partial<SetEntry>) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Type, side, share of the training max or the top set, effort and removal of one set. */
export function SetMenu({ target, exercise, sets, set, anchor, onChange, onRemove, onClose }: SetMenuProps) {
  const m = useMessages();
  const settings = useAppSelector((state) => state.settings);
  const unit = useAppSelector(selectUnitOf)(exercise.id);

  const dropWeightOf = () =>
    dropWeight({
      sets,
      setId: set.id,
      percent: Number(settings.dropShare),
      exercise,
      unit,
      steps: inUnit(settings.steps, unit, settings.unit),
      loading: supplyFor(exercise, unit, settings),
    });

  return (
    <Prompt anchor={anchor} title={`${m.editor.set} ${sets.indexOf(set) + 1}`} onClose={onClose}>
      <div className="chips" role="radiogroup" aria-label={m.editor.setType}>
        {SET_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={set.type === type}
            className="chip"
            onClick={() => {
              // One tap applies and closes; tapping the active type takes it back
              const next = set.type === type ? "normal" : type;
              const weight = next === "drop" ? dropWeightOf() : null;
              const share = next === "backoff" ? Number(settings.backOffShare) : null;
              onChange(set, { type: next, share, ...(weight !== null && { weight }) });
              onClose();
            }}
          >
            {m.editor.types[type]}
          </button>
        ))}
      </div>
      {exercise.unilateral && (
        <div className="chips" role="radiogroup" aria-label={m.editor.side}>
          {(["left", "right", null] as const).map((side) => (
            <button
              key={side ?? "none"}
              type="button"
              role="radio"
              aria-checked={set.side === side}
              className="chip"
              onClick={() => onChange(set, { side })}
            >
              {m.editor.sides[side ?? "none"]}
            </button>
          ))}
        </div>
      )}
      {set.type === "backoff" && MEASUREMENTS[exercise.measurement].fields.some((field) => field === "weight") && (
        <NumberField
          stacked
          label={m.editor.share}
          kind="integer"
          value={set.share ?? null}
          unset={m.editor.percentOff}
          clearLabel={m.editor.percentOff}
          onChange={(share) => onChange(set, { share: share ? Math.min(100, Math.round(share)) : null })}
        />
      )}
      {target === "template" && set.type !== "backoff" && exercise.measurement === "weightReps" && (
        <NumberField
          stacked
          label={m.editor.percent}
          kind="integer"
          value={set.percent ?? null}
          unset={m.editor.percentOff}
          clearLabel={m.editor.percentOff}
          onChange={(percent) =>
            onChange(set, { percent: percent ? Math.min(MAX_PERCENT, Math.round(percent)) : null })
          }
        />
      )}
      {target !== "template" && (
        <ChoiceField
          stacked
          label={m.editor[settings.effortScale]}
          value={set.rpe ?? 0}
          options={[
            { value: 0, label: m.editor.effortNone },
            ...RPE_VALUES.map((value) => ({ value, label: String(effortValue(value, settings.effortScale)) })),
          ]}
          onChange={(rpe) => onChange(set, { rpe: rpe || null })}
        />
      )}
      <button type="button" className="button button--danger" onClick={onRemove}>
        {m.editor.removeSet}
      </button>
      <button type="button" className="button button--primary" onClick={onClose}>
        {m.common.done}
      </button>
    </Prompt>
  );
}
