import { bodyReport } from "../../../core/health/composition";
import { bodyNeeds } from "../../../core/health/missing";
import { useFormat, useMessages } from "../../../i18n";
import { useFocusWhenFilled } from "../../components/useFocusWhenFilled";
import { Facts } from "./Facts";
import { MissingValues } from "./MissingValues";
import { ProfileRows } from "./ProfileRows";
import { useBody } from "./useBody";

export function BodyResults() {
  const m = useMessages();
  const format = useFormat();
  const { body, weight } = useBody();
  const report = bodyReport(body);
  const needs = bodyNeeds(body);
  const result = useFocusWhenFilled<HTMLHeadingElement>(needs.length);
  const number = (value: number | null | undefined, digits = 1) =>
    value === null || value === undefined ? null : format.number(value, digits);
  const { bmi, bodyFat, healthyKg, idealKg, ffmi } = report;

  return (
    <>
      <ProfileRows names={["sex", "birthYear", "heightCm"]} />
      <p className="hint">{m.health.source}</p>
      <MissingValues needs={needs} />
      <Facts
        titleRef={result}
        title={m.health.weight}
        facts={[
          { label: "BMI", value: number(bmi?.value), hint: bmi ? m.health.bmi[bmi.category] : undefined },
          { label: m.health.healthy, value: healthyKg && `${weight(healthyKg[0])} – ${weight(healthyKg[1])}` },
          ...Object.entries(idealKg ?? {}).map(([name, kilograms]) => ({
            label: m.health.ideal(name[0]!.toUpperCase() + name.slice(1)),
            value: weight(kilograms),
          })),
        ]}
      />
      <Facts
        title={m.health.composition}
        facts={[
          {
            label: m.health.bodyFat,
            value: bodyFat && `${format.number(bodyFat.percent, 1)} %`,
            hint: bodyFat
              ? `${m.health.fatClass[bodyFat.category]} · ${m.health.fatSource[bodyFat.source]}`
              : undefined,
          },
          {
            label: m.health.idealFat,
            value: bodyFat?.idealPercent ? `${format.number(bodyFat.idealPercent, 1)} %` : null,
          },
          { label: m.health.fatMass, value: bodyFat && weight(bodyFat.fatKg) },
          { label: m.health.leanMass, value: bodyFat && weight(bodyFat.leanKg) },
          {
            label: "FFMI",
            value: number(ffmi?.value),
            hint: ffmi ? m.health.normalised(number(ffmi.normalised)!) : "",
          },
          { label: m.health.waistToHeight, value: number(report.waistToHeight, 2), hint: m.health.below(number(0.5)!) },
          {
            label: m.health.waistToHip,
            value: number(report.waistToHip, 2),
            hint: m.health.below(number(body.sex === "male" ? 0.9 : 0.85, 2)!),
          },
          { label: m.health.surface, value: report.surface === null ? null : `${number(report.surface, 2)} m²` },
        ]}
      />
    </>
  );
}
