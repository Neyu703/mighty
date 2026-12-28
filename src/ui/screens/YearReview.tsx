import { isAwayWeek } from "../../core/away";
import { fromKg } from "../../core/units";
import type { Workout } from "../../core/types";
import { yearReviewOf } from "../../core/yearReview";
import { useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { selectBodyKgAt, selectVolumeFactor, selectExerciseMap } from "../../store/selectors";
import { Sheet } from "../components/Sheet";

interface YearReviewProps {
  year: number;
  workouts: Workout[];
  onClose: () => void;
}

export function YearReview({ year, workouts, onClose }: YearReviewProps) {
  const m = useMessages();
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const exercises = useAppSelector(selectExerciseMap);
  const bodyKgAt = useAppSelector(selectBodyKgAt);
  const factorOf = useAppSelector(selectVolumeFactor);
  const away = useAppSelector((state) => state.settings.away);
  const review = yearReviewOf(
    workouts,
    (id) => exercises.get(id)?.measurement ?? "reps",
    year,
    bodyKgAt,
    factorOf,
    (monday) => isAwayWeek(away, monday),
  );
  const tiles = [
    [m.insights.weekMetrics.workouts, format.number(review.workouts, 0)],
    [m.insights.weekMetrics.seconds, `${format.number(review.seconds / 3600, 1)} h`],
    [m.insights.weekMetrics.sets, format.number(review.sets, 0)],
    [m.insights.weekMetrics.volume, `${format.number(fromKg(review.volume, unit), 0)} ${unit}`],
    [m.year.streak, m.insights.weeks(review.streak)],
    [m.year.records, format.number(review.records, 0)],
    [m.year.month, review.month === null ? "–" : format.monthName(review.month)],
    [m.year.weekday, format.weekdayName(review.weekday)],
  ];

  return (
    <Sheet title={m.year.title(year)} onClose={onClose}>
      <dl className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="listTitle">{m.year.top}</h3>
      <dl className="list">
        {review.top.map((item) => (
          <div key={item.exerciseId} className="row row--static">
            <dt className="row__text">{exercises.get(item.exerciseId)?.name ?? "?"}</dt>
            <dd className="row__value">{m.year.times(item.workouts)}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
