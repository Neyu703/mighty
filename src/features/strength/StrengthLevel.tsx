import { useState } from "react";
import { entriesOf, valueAt } from "../../core/body";
import type { Session } from "../../core/stats";
import { bestEstimate, standingOf } from "../../core/strength";
import { COMPETITION_LIFTS, STRENGTH } from "../../data/strength";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import "./strength.scss";

interface StrengthLevelProps {
  exerciseId: string;
  sessions: Session[];
  /** A weight in kg as text in the unit of the exercise. */
  writeWeight: (kg: number) => string;
}

/** Nothing for exercises that are no competition lift. */
export function StrengthLevel({ exerciseId, sessions, writeWeight }: StrengthLevelProps) {
  const m = useMessages();
  const shown = useAppSelector((state) => state.settings.strengthLevel);
  const sex = useAppSelector((state) => state.settings.sex);
  const body = useAppSelector((state) => state.body);
  const [now] = useState(Date.now);
  const lift = COMPETITION_LIFTS[exerciseId];
  if (!shown || !lift) {
    return null;
  }
  const bodyKg = valueAt(entriesOf(Object.values(body), "weight"), now);
  const oneRepMax = bestEstimate(sessions);
  const missing = oneRepMax === 0 ? m.strength.needsSet : bodyKg === 0 ? m.strength.needsWeight : null;
  const standing = missing ? null : standingOf(STRENGTH, { sex, bodyKg }, lift, oneRepMax);
  const headline =
    standing &&
    (standing.percent === 0
      ? m.strength.lowest
      : standing.top
        ? m.strength.top(standing.percent)
        : m.strength.above(standing.percent));

  return (
    <section className="card strength">
      <h3 className="card__title">{m.strength.title}</h3>
      {standing ? (
        <>
          <p className="strength__headline">{headline}</p>
          <div className="strength__track" aria-hidden="true">
            <div className="strength__fill" style={{ inlineSize: `${standing.percent}%` }} />
          </div>
          <p className="hint">
            {m.strength.basis(writeWeight(oneRepMax), writeWeight(bodyKg), m.strength.lifters[sex])}
          </p>
          <p className="hint">{m.strength.caveat(STRENGTH.source)}</p>
        </>
      ) : (
        <p className="hint">{missing}</p>
      )}
    </section>
  );
}
