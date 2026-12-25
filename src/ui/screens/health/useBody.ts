import { useState } from "react";
import { bodyNumbersOf } from "../../../core/body";
import { fromKg } from "../../../core/units";
import { useFormat } from "../../../i18n";
import { useAppSelector } from "../../../store";

/** The numbers about the person, and how to write a weight in the chosen unit. */
export function useBody() {
  const format = useFormat();
  const [now] = useState(Date.now);
  const unit = useAppSelector((state) => state.settings.unit);
  const sex = useAppSelector((state) => state.settings.sex);
  const birthYear = useAppSelector((state) => state.settings.birthYear);
  const heightCm = useAppSelector((state) => state.settings.heightCm);
  const entries = useAppSelector((state) => state.body);
  return {
    now,
    unit,
    body: bodyNumbersOf(Object.values(entries), { sex, birthYear, heightCm }, now),
    weight: (kilograms: number) => `${format.number(fromKg(kilograms, unit), 1)} ${unit}`,
  };
}
