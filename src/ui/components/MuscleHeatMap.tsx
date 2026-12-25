import { heatOf, type MuscleSets } from "../../core/insights";
import { HEAT_LEVELS } from "../../data/insights";
import { MUSCLES } from "../../data/muscles";
import { useFormat, useMessages } from "../../i18n";
import { BodyFigure } from "./BodyFigure";
import type { MuscleShades } from "./bodyScene";
import { shadeMode, SHADES } from "./muscleShades";

/** The sets per muscle on the figure: the stronger the colour, the more sets. */
interface MuscleHeatMapProps {
  muscles: MuscleSets[];
  /** The sets are shown per week of this many. */
  weeks: number;
  /** Describes the colour scale when it is not about weeks. */
  scaleLabel?: (most: string) => string;
}

export function MuscleHeatMap({ muscles, weeks, scaleLabel }: MuscleHeatMapProps) {
  const m = useMessages();
  const format = useFormat();
  const heat = heatOf(muscles);
  const shades: MuscleShades = Object.fromEntries(
    Object.entries(heat).map(([muscle, level]) => [muscle, `heat${level}`]),
  );
  const palette = SHADES[shadeMode()];
  const most = format.number((muscles[0]?.sets ?? 0) / weeks, 1);
  const untrained = MUSCLES.filter((muscle) => !heat[muscle]);

  return (
    <div className="model">
      <BodyFigure shades={shades} />
      <div className="heatScale" role="img" aria-label={(scaleLabel ?? m.insights.heatScale)(most)}>
        <span>0</span>
        {(["idle", ...HEAT_LEVELS.map((level) => `heat${level}` as const)] as const).map((shade) => (
          <span key={shade} className="heatScale__step" style={{ background: palette[shade] }} />
        ))}
        <span>{most}</span>
      </div>
      {untrained.length > 0 && (
        <p className="hint">{m.insights.untrained(untrained.map((muscle) => m.muscles[muscle]).join(", "))}</p>
      )}
    </div>
  );
}
