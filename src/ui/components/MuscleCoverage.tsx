import { useState } from "react";
import { coveredMuscles } from "../../core/insights";
import type { WorkoutExercise } from "../../core/types";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { MuscleHeatMap } from "./MuscleHeatMap";
import { Sheet } from "./Sheet";

/** Button that shows which muscles a workout or template covers, with the sets of each. */
export function MuscleCoverage({ exercises }: { exercises: WorkoutExercise[] }) {
  const m = useMessages();
  const format = useFormat();
  const known = useAppSelector(selectExerciseMap);
  const [open, setOpen] = useState(false);
  const muscles = open ? coveredMuscles({ exercises }, (id) => known.get(id)) : [];

  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}>
        {m.muscleCoverage.button}
      </button>
      {open && (
        <Sheet
          title={m.muscleCoverage.button}
          onClose={() => setOpen(false)}
          closeIcon="close"
          closeLabel={m.common.back}
        >
          {muscles.length === 0 ? (
            <p className="empty">{m.muscleCoverage.none}</p>
          ) : (
            <>
              <section className="card">
                <MuscleHeatMap muscles={muscles} weeks={1} scaleLabel={m.muscleCoverage.scale} />
              </section>
              <dl className="list">
                {muscles.map(({ muscle, sets }) => (
                  <div key={muscle} className="row row--static">
                    <dt className="row__text">{m.muscles[muscle]}</dt>
                    <dd>{m.muscleCoverage.sets(format.number(sets, 1))}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
