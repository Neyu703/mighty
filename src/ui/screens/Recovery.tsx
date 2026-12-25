import { useState } from "react";
import { recoveryOf } from "../../core/insights";
import { HEAT_LEVELS } from "../../data/insights";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { RankedBars } from "../charts/RankedBars";
import { BodyFigure } from "../components/BodyFigure";
import type { MuscleShades } from "../components/bodyScene";
import { shadeMode, SHADES } from "../components/muscleShades";
import { Sheet } from "../components/Sheet";

export function Recovery({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const [now] = useState(Date.now);
  const muscles = recoveryOf(workouts, (id) => exercises.get(id), now);
  const tired = muscles.filter(({ recovered }) => recovered < 1);
  const rested = muscles.filter(({ recovered }) => recovered === 1);
  // The stronger the colour, the more tired; the figure and the bars come from the same numbers
  const shades: MuscleShades = Object.fromEntries(
    tired.map(({ muscle, recovered }) => [
      muscle,
      `heat${HEAT_LEVELS[Math.ceil((1 - recovered) * HEAT_LEVELS.length) - 1]!}`,
    ]),
  );
  const palette = SHADES[shadeMode()];

  return (
    <Sheet title={m.recovery.title} onClose={onClose}>
      <section className="card">
        <div className="model">
          <BodyFigure shades={shades} />
          <div className="heatScale" role="img" aria-label={m.recovery.scale}>
            <span>{m.recovery.rested}</span>
            {(["idle", ...HEAT_LEVELS.map((level) => `heat${level}` as const)] as const).map((shade) => (
              <span key={shade} className="heatScale__step" style={{ background: palette[shade] }} />
            ))}
            <span>{m.recovery.tired}</span>
          </div>
        </div>
        <p className="hint">{m.recovery.estimate}</p>
      </section>
      {tired.length > 0 && (
        <section className="card">
          <RankedBars
            items={tired.map(({ muscle, recovered }) => ({
              key: muscle,
              label: m.muscles[muscle],
              value: recovered,
              max: 1,
              text: m.recovery.percent(Math.floor(recovered * 100)),
            }))}
          />
        </section>
      )}
      {rested.length > 0 && (
        <p className="hint">{m.recovery.restedList(rested.map(({ muscle }) => m.muscles[muscle]).join(", "))}</p>
      )}
    </Sheet>
  );
}
