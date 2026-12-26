import { useState } from "react";
import { bodyUnit, entriesOf, shownValue, storedValue } from "../../core/body";
import { withinRange } from "../../core/insights";
import type { BodyEntry } from "../../core/types";
import { BODY_KINDS, BODY_METRICS, type BodyKind } from "../../data/body";
import { CHART_RANGES, type ChartRange } from "../../data/insights";
import { useLanguage, useFormat, useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { BodyEntryDialog } from "../components/BodyEntryDialog";
import { Icon } from "../components/Icon";
import { Photos } from "../../features/photos/Photos";
import { Calculators } from "./health/Calculators";

const PAGE = 20;

/** One measurement of the body over time: the chart, and every entry to correct or remove. */
export function Body() {
  const m = useMessages();
  const format = useFormat();
  const [kind, setKind] = useState<BodyKind>("weight");
  const language = useLanguage();
  const unit = useAppSelector((state) => state.settings.unit);
  const lengthUnit = useAppSelector((state) => state.settings.lengthUnit);
  const units = { unit, lengthUnit };
  const all = useAppSelector((state) => state.body);
  const [range, setRange] = useState<ChartRange>("year");
  const [shown, setShown] = useState(PAGE);
  /** The entry the dialog is open for. */
  const [editing, setEditing] = useState<BodyEntry | "new" | null>(null);
  const [now] = useState(Date.now);
  const [calculating, setCalculating] = useState(false);
  const [viewingPhotos, setViewingPhotos] = useState(false);
  const entries = entriesOf(Object.values(all), kind);
  const shownUnit = bodyUnit(kind, units);
  const write = (value: number) => `${format.number(shownValue(kind, value, units), 1)} ${shownUnit}`;
  const name = (key: BodyKind) => BODY_METRICS[key].label[language];
  const points = withinRange(
    entries.map(({ time, value }) => ({ time, value })),
    range,
    now,
  );

  return (
    <>
      <Choice
        label={m.body.measurement}
        options={BODY_KINDS.map((key) => [key, name(key)] as const)}
        value={kind}
        onPick={(next) => {
          setKind(next);
          setShown(PAGE);
        }}
      />
      <button type="button" className="button button--primary" onClick={() => setEditing("new")}>
        {m.body.add}
      </button>
      {entries.length === 0 ? (
        <p className="empty">{m.body.empty}</p>
      ) : (
        <>
          <Choice
            label={m.insights.range}
            options={(Object.keys(CHART_RANGES) as ChartRange[]).map((key) => [key, m.insights.ranges[key]] as const)}
            value={range}
            onPick={setRange}
          />
          <section className="card">
            {points.length === 0 ? (
              <p className="empty">{m.insights.noPoints}</p>
            ) : (
              <TrendChart
                key={`${kind}-${range}`}
                kind="line"
                title={name(kind)}
                data={points.map((point) => ({
                  key: point.time,
                  at: point.time,
                  label: format.day(point.time),
                  value: point.value,
                }))}
                format={write}
                unitSize={storedValue(kind, 1, units)}
              />
            )}
          </section>
          <ul className="list">
            {entries
              .map((entry, index) => ({ entry, before: entries[index - 1] }))
              .reverse()
              .slice(0, shown)
              .map(({ entry, before }) => (
                <li key={entry.id}>
                  <button type="button" className="row" onClick={() => setEditing(entry)}>
                    <span className="row__text">
                      <span>{format.day(entry.time)}</span>
                      {before && (
                        <small>{format.change(shownValue(kind, entry.value - before.value, units), shownUnit)}</small>
                      )}
                    </span>
                    <span className="row__value">{write(entry.value)}</span>
                  </button>
                </li>
              ))}
          </ul>
          {entries.length > shown && (
            <button type="button" className="button" onClick={() => setShown(shown + PAGE)}>
              {m.history.showMore}
            </button>
          )}
        </>
      )}
      <div className="list">
        <button type="button" className="row" onClick={() => setViewingPhotos(true)}>
          <span className="row__text">{m.photos.title}</span>
          <Icon name="chevron" />
        </button>
        <button type="button" className="row" onClick={() => setCalculating(true)}>
          <span className="row__text">{m.health.title}</span>
          <Icon name="chevron" />
        </button>
      </div>
      {viewingPhotos && <Photos onClose={() => setViewingPhotos(false)} />}
      {calculating && <Calculators onClose={() => setCalculating(false)} />}
      {editing && (
        <BodyEntryDialog kind={kind} entry={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
