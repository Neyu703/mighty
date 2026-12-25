import { useEffect } from "react";
import { plateShape } from "../../core/plates";
import type { WeightUnit } from "../../core/types";
import type { BarbellScene } from "../../shared/three/barbellScene";
import { useScene } from "../../shared/three/useScene";

interface PlateBarProps {
  /** Plates of one side, heaviest first. */
  perSide: number[];
  unit: WeightUnit;
  label: string;
}

/** The loaded side of the bar: in 3D, and flat while that loads or where it cannot run. */
export function PlateBar({ perSide, unit, label }: PlateBarProps) {
  const { host, view, possible } = useScene<BarbellScene>(async (element, onLost) => {
    const { createBarbellScene } = await import("../../shared/three/barbellScene");
    return createBarbellScene(element, onLost);
  });
  const key = `${unit}:${perSide.join()}`;
  useEffect(() => view?.load(perSide.map((size) => plateShape(size, unit))), [view, key]);

  const flat = (
    <div className="plateBar">
      {perSide.map((size, index) => (
        <span key={index} className="plateBar__plate" style={{ height: `${100 * plateShape(size, unit).diameter}%` }}>
          {size}
        </span>
      ))}
    </div>
  );
  if (!possible) {
    return (
      <div role="img" aria-label={label}>
        {flat}
      </div>
    );
  }
  return (
    <>
      <div ref={host} className="barbell" role="img" aria-label={label}>
        {!view && flat}
      </div>
      {view && <p className="barbell__legend">{label}</p>}
    </>
  );
}
