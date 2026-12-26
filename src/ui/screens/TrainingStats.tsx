import { useState } from "react";
import { balancesOf, fitTrend, muscleSetsOf, weeksOf, weeksSpanned } from "../../core/insights";
import { fromKg, toKg } from "../../core/units";
import { yearsOf } from "../../core/yearReview";
import type { Muscle } from "../../data/muscles";
import { OVERVIEW_WEEKS, WEEK_METRICS, type OverviewRange, type WeekMetric } from "../../data/insights";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectVolumeFactor, selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { Choice } from "../charts/Choice";
import { RankedBars } from "../charts/RankedBars";
import { TrendChart } from "../charts/TrendChart";
import { MuscleHeatMap } from "../components/MuscleHeatMap";

import { Icon } from "../components/Icon";
import { Balance } from "./Balance";
import { Group } from "../../shared/ui/Group";
import { MuscleWeeks } from "./MuscleWeeks";
import { Recovery } from "./Recovery";
import { StuckLifts } from "./StuckLifts";
import { WeekTargets } from "./WeekTargets";
import { monthsOf } from "../../core/monthReport";
import { MonthReport } from "./MonthReport";
import { YearReview } from "./YearReview";

/** Totals across all exercises. */
export function TrainingStats() {
  const m = useMessages();
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const workouts = useAppSelector(selectWorkouts);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const [range, setRange] = useState<OverviewRange>("quarter");
  const [metric, setMetric] = useState<WeekMetric>("workouts");
  const [now] = useState(Date.now);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [month, setMonth] = useState<number | null>(null);
  const [allMonths, setAllMonths] = useState(false);
  const count = OVERVIEW_WEEKS[range] ?? weeksSpanned(workouts, now);
  const weeks = weeksOf(workouts, (id) => exercises.get(id)?.measurement ?? "reps", count, now, bodyKgAt, factorOf);
  const total = (key: WeekMetric) => weeks.reduce((sum, week) => sum + week[key], 0);
  /** Stored units in one shown unit: kilograms per pound, seconds per hour. */
  const unitSize: Partial<Record<WeekMetric, number>> = { volume: toKg(1, unit), seconds: 3600 };
  const write = (key: WeekMetric, value: number) => {
    if (key === "volume") {
      return `${format.number(fromKg(value, unit), 0)} ${unit}`;
    }
    return key === "seconds" ? `${format.number(value / unitSize.seconds!, 1)} h` : format.number(value, 0);
  };
  const showTrend = useAppSelector((state) => state.settings.trendLines);
  const trend = showTrend
    ? fitTrend(
        // The running week is not over yet and would bend the line down
        weeks.slice(0, -1).map((week) => ({ time: week.start, value: week[metric] })),
        "least-squares",
      )
    : null;
  const muscles = muscleSetsOf(workouts, (id) => exercises.get(id), weeks[0]!.start);

  return (
    <>
      <Choice
        label={m.insights.range}
        options={(Object.keys(OVERVIEW_WEEKS) as OverviewRange[]).map(
          (key) => [key, m.insights.overviewRanges[key]] as const,
        )}
        value={range}
        onPick={setRange}
      />
      <dl className="tiles">
        {WEEK_METRICS.map((key) => (
          <div key={key}>
            <dt>{m.insights.weekMetrics[key]}</dt>
            <dd>{write(key, total(key))}</dd>
          </div>
        ))}
      </dl>
      <div className="wide wide--blocks">
        <div>
          <h2 className="listTitle">{m.insights.perWeek}</h2>
          <Choice
            look="segments"
            label={m.insights.perWeek}
            options={WEEK_METRICS.map((key) => [key, m.insights.weekMetrics[key]] as const)}
            value={metric}
            onPick={setMetric}
          />
          <section className="card">
            <TrendChart
              key={`${metric}-${range}`}
              kind="bar"
              title={`${m.insights.weekMetrics[metric]}, ${m.insights.perWeek}`}
              data={weeks.map((week) => ({
                key: week.start,
                label: format.day(week.start),
                value: week[metric],
              }))}
              format={(value) => write(metric, value)}
              unitSize={unitSize[metric]}
              trend={trend?.values}
            />
          </section>
        </div>
        <div>
          <Group title={m.insights.muscleSets} folded>
            <section className="card">
              <MuscleHeatMap muscles={muscles} weeks={count} />
              {muscles.length > 0 && (
                <RankedBars
                  onPick={(key) => setMuscle(key as Muscle)}
                  items={muscles.map(({ muscle, sets }) => ({
                    key: muscle,
                    label: m.muscles[muscle],
                    value: sets,
                    text: format.number(sets / count, 1),
                  }))}
                />
              )}
              <p className="hint">{m.insights.muscleHint}</p>
            </section>
          </Group>
          {balancesOf(muscles).length > 0 && (
            <Group title={m.balance.title} folded>
              <Balance muscles={muscles} />
            </Group>
          )}
          <Group title={m.insights.weekTargets} folded>
            <WeekTargets onPick={setMuscle} />
          </Group>
          {/* Sized like the folds around it; the arrow to the side says that a page opens */}
          <button type="button" className="group__fold" onClick={() => setRecovery(true)}>
            {m.recovery.title}
            <Icon name="chevron" />
          </button>
          {recovery && <Recovery onClose={() => setRecovery(false)} />}
          <StuckLifts />
          <Group title={m.month.heading} folded>
            <div className="list">
              {monthsOf(workouts)
                .slice(0, allMonths ? undefined : 3)
                .map((item) => (
                  <button key={item} type="button" className="row" onClick={() => setMonth(item)}>
                    <span className="row__text">{format.month(item)}</span>
                    <Icon name="chevron" />
                  </button>
                ))}
            </div>
            {!allMonths && monthsOf(workouts).length > 3 && (
              <button type="button" className="button button--quiet button--small" onClick={() => setAllMonths(true)}>
                {m.month.all}
              </button>
            )}
          </Group>
          <Group title={m.year.heading} folded>
            <div className="list">
              {yearsOf(workouts).map((item) => (
                <button key={item} type="button" className="row" onClick={() => setYear(item)}>
                  <span className="row__text">{item}</span>
                  <Icon name="chevron" />
                </button>
              ))}
            </div>
          </Group>
        </div>
      </div>
      {month !== null && <MonthReport month={month} workouts={workouts} onClose={() => setMonth(null)} />}
      {year !== null && <YearReview year={year} workouts={workouts} onClose={() => setYear(null)} />}
      {muscle && <MuscleWeeks muscle={muscle} onClose={() => setMuscle(null)} />}
    </>
  );
}
