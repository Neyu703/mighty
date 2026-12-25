import type { MuscleUsage } from "../../data/muscles";
import { useMessages } from "../../i18n";
import { BodyFigure } from "./BodyFigure";
import type { MuscleShades } from "./bodyScene";

/** Which muscles an exercise trains, on the figure and in words. */
export function MuscleModel({ usage }: { usage: MuscleUsage }) {
  const m = useMessages();
  const shades: MuscleShades = Object.fromEntries([
    ...usage.secondary.map((muscle) => [muscle, "secondary"]),
    ...usage.primary.map((muscle) => [muscle, "primary"]),
  ]);

  return (
    <div className="model">
      <BodyFigure shades={shades} />
      <dl className="model__legend">
        {(["primary", "secondary"] as const).map(
          (role) =>
            usage[role].length > 0 && (
              <div key={role}>
                <dt className={`model__${role}`}>{m.model[role]}</dt>
                <dd>{usage[role].map((muscle) => m.muscles[muscle]).join(", ")}</dd>
              </div>
            ),
        )}
      </dl>
    </div>
  );
}
