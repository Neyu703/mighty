import { dailyEnergy } from "../../../core/health/energy";
import { planNeeds } from "../../../core/health/missing";
import { planWeight, weeklyKg } from "../../../core/health/planner";
import { fromKg, toKg } from "../../../core/units";
import { useFormat, useMessages } from "../../../i18n";
import { useAppDispatch, useAppSelector } from "../../../store";
import { settingsSlice } from "../../../store/slices";
import { TrendChart } from "../../charts/TrendChart";
import { NumberField } from "../../components/NumberField";
import { useFocusWhenFilled } from "../../components/useFocusWhenFilled";
import { useEnergy } from "./EnergyResults";
import { Facts } from "./Facts";
import { MissingValues } from "./MissingValues";
import { ProfileRows } from "./ProfileRows";
import { useBody } from "./useBody";

export function PlanResults() {
  const m = useMessages();
  const format = useFormat();
  const energy = useEnergy();
  const dispatch = useAppDispatch();
  const { body, weight, unit, now } = useBody();
  const goalKg = useAppSelector((state) => state.settings.goalKg);
  const pace = useAppSelector((state) => state.settings.kgPerWeek);
  const kgPerWeek = weeklyKg(pace, unit);
  const activity = useAppSelector((state) => state.settings.activity);
  const formula = useAppSelector((state) => state.settings.bmrFormula);
  const needAt = (weightKg: number) => dailyEnergy({ ...body, weightKg }, activity, formula);
  const needs = planNeeds(body, activity, formula);
  const result = useFocusWhenFilled<HTMLHeadingElement>(needs.length);
  const plan =
    needAt(body.weightKg) === null
      ? null
      : planWeight({
          sex: body.sex,
          heightCm: body.heightCm,
          currentKg: body.weightKg,
          goalKg,
          kgPerWeek,
          needAt: (weightKg) => needAt(weightKg)!,
          now,
        });

  return (
    <>
      <div className="list">
        <NumberField
          label={`${m.health.goal} (${unit})`}
          kind="decimal"
          value={goalKg > 0 ? fromKg(goalKg, unit) : null}
          onChange={(value) =>
            dispatch(settingsSlice.actions.settingsChanged({ goalKg: value === null ? 0 : toKg(value, unit) }))
          }
        />
      </div>
      <ProfileRows names={["kgPerWeek"]} />
      {plan === null ? (
        <>
          {goalKg <= 0 && <p className="hint">{m.health.goalMissing}</p>}
          <MissingValues needs={needs} titleRef={result} />
        </>
      ) : (
        <>
          {plan.underweight && <p className="hint">{m.health.underweight}</p>}
          {plan.belowMinimum && <p className="hint">{m.health.belowMinimum}</p>}
          <Facts
            titleRef={result}
            title={m.health.plan}
            facts={[
              { label: m.health.duration, value: m.insights.weeks(plan.weeks) },
              { label: m.health.reached, value: format.day(plan.points.at(-1)!.time) },
              { label: m.health.startEnergy, value: energy(plan.points[0]!.kcal) },
              { label: m.health.endEnergy, value: energy(plan.points.at(-1)!.kcal) },
            ]}
          />
          <section className="card">
            <TrendChart
              key={`${goalKg}-${kgPerWeek}`}
              kind="line"
              title={m.health.plan}
              data={plan.points.map((point) => ({
                key: point.time,
                at: point.time,
                label: format.day(point.time),
                value: point.weightKg,
              }))}
              format={weight}
              unitSize={toKg(1, unit)}
            />
          </section>
        </>
      )}
    </>
  );
}
