import type { Workout } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";

interface AsideSwitchProps {
  workout: Workout;
  onChange: (aside: boolean) => void;
}

/** Keeps a bad day or a test from steering the next weights. */
export function AsideSwitch({ workout, onChange }: AsideSwitchProps) {
  const m = useMessages();
  const suggestions = useAppSelector((state) => state.settings.suggestions);
  return suggestions ? (
    <label className="row row--static">
      <span className="row__text">
        <span>{m.aside.title}</span>
        <small>{m.aside.hint}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        checked={workout.aside === true}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  ) : null;
}
