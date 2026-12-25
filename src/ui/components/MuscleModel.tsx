import { useState } from "react";
import type { MuscleUsage } from "../../data/muscles";
import { useMessages } from "../../i18n";
import { useFigureMessages } from "../../i18n/figure";
import type { MotionName } from "../../shared/three/figure/figure";
import { Choice } from "../charts/Choice";
import { BodyFigure } from "./BodyFigure";
import { BodyMotion } from "./BodyMotion";
import type { MuscleShades } from "./bodyScene";

/** The catalogue exercises the figure can perform. */
const MOTIONS: Partial<Record<string, MotionName>> = {
  "squat-barbell": "squat",
  "lat-pulldown-cable": "latpulldown",
  "lat-pulldown-machine": "latpulldown",
};

/** Which muscles an exercise trains, on the figure and in words. */
export function MuscleModel({ usage, exerciseId }: { usage: MuscleUsage; exerciseId: string }) {
  const m = useMessages();
  const text = useFigureMessages();
  const motion = MOTIONS[exerciseId];
  const [shown, setShown] = useState<"motion" | "muscles">("motion");
  const shades: MuscleShades = Object.fromEntries([
    ...usage.secondary.map((muscle) => [muscle, "secondary"]),
    ...usage.primary.map((muscle) => [muscle, "primary"]),
  ]);

  return (
    <div className="model">
      {motion && (
        <Choice
          look="segments"
          label={m.model.view}
          options={[
            ["motion", text.motion],
            ["muscles", text.muscles],
          ]}
          value={shown}
          onPick={setShown}
        />
      )}
      {motion && shown === "motion" ? <BodyMotion motion={motion} usage={usage} /> : <BodyFigure shades={shades} />}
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
