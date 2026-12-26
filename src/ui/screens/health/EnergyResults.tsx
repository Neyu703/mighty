import { dailyEnergy, energyForChange, macrosOf, restingEnergy, waterNeed } from "../../../core/health/energy";
import { energyNeeds } from "../../../core/health/missing";
import { KJ_PER_KCAL, WEEKLY_CHANGES } from "../../../data/health";
import { useFormat, useMessages } from "../../../i18n";
import { useAppSelector } from "../../../store";
import { useFocusWhenFilled } from "../../components/useFocusWhenFilled";
import { Facts } from "./Facts";
import { MissingValues } from "./MissingValues";
import { ProfileRows } from "./ProfileRows";
import { useBody } from "./useBody";

export function useEnergy() {
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.energyUnit);
  return (kcal: number) =>
    unit === "kj" ? `${format.number(kcal * KJ_PER_KCAL, 0)} kJ` : `${format.number(kcal, 0)} kcal`;
}

export function EnergyResults() {
  const m = useMessages();
  const format = useFormat();
  const write = useEnergy();
  const { body, weight } = useBody();
  const activity = useAppSelector((state) => state.settings.activity);
  const formula = useAppSelector((state) => state.settings.bmrFormula);
  const protein = Number(useAppSelector((state) => state.settings.proteinPerKg));
  const fatShare = Number(useAppSelector((state) => state.settings.fatShare)) / 100;
  const needs = energyNeeds(body);
  const result = useFocusWhenFilled<HTMLHeadingElement>(needs.length);
  const resting = restingEnergy(body);
  const need = dailyEnergy(body, activity, formula);
  const macros = need === null ? null : macrosOf(need, body.weightKg, protein, fatShare);
  const grams = (value: number | undefined) => (value === undefined ? null : `${format.number(value, 0)} g`);

  return (
    <>
      <ProfileRows names={["activity", "bmrFormula", "proteinPerKg", "fatShare", "energyUnit"]} />
      <MissingValues needs={needs} />
      <Facts
        titleRef={result}
        title={m.health.daily}
        facts={[
          { label: m.health.need, value: need === null ? null : write(need) },
          ...Object.entries(resting).map(([name, kcal]) => ({
            label: m.health.resting(m.health.formulas[name as keyof typeof resting]),
            value: kcal === null ? null : write(kcal),
          })),
        ]}
      />
      <Facts
        title={m.health.macros}
        facts={[
          { label: m.health.protein, value: grams(macros?.protein) },
          { label: m.health.fat, value: grams(macros?.fat) },
          { label: m.health.carbs, value: grams(macros?.carbs) },
          {
            label: m.health.water,
            value: body.weightKg > 0 ? `${format.number(waterNeed(body.weightKg), 1)} l` : null,
          },
        ]}
      />
      <Facts
        title={m.health.goals}
        facts={WEEKLY_CHANGES.map((change) => ({
          label:
            change === 0 ? m.health.keep : m.health.perWeek(`${change > 0 ? "+" : "−"}${weight(Math.abs(change))}`),
          value: need === null ? null : write(energyForChange(need, change)),
        }))}
      />
    </>
  );
}
