import { useState } from "react";
import { bodyUnit, entriesOf, fromDateInput, isPlausible, shownValue, storedValue, toDateInput } from "../../core/body";
import { withinRange } from "../../core/insights";
import { newId } from "../../core/ids";
import type { BodyEntry } from "../../core/types";
import { BODY_KINDS, BODY_METRICS, type BodyKind } from "../../data/body";
import { CHART_RANGES, type ChartRange } from "../../data/insights";
import { useLanguage, useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { bodySlice } from "../../store/slices";
import { Choice } from "../charts/Choice";
import { TrendChart } from "../charts/TrendChart";
import { Icon } from "../components/Icon";
import { NumberField } from "../components/NumberDialog";
import { Prompt } from "../components/Prompt";
import { Photos } from "../../features/photos/Photos";
import { Calculators } from "./health/Calculators";

const PAGE = 20;

/** The entry being written; a new one starts with the latest value, so small changes are quick. */
interface Draft {
  id: string;
  time: number;
  /** In the display unit. */
  value: number | null;
  stored: boolean;
}

/** One measurement of the body over time: the chart, and every entry to correct or remove. */
export function Body() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const [kind, setKind] = useState<BodyKind>("weight");
  const language = useLanguage();
  const unit = useAppSelector((state) => state.settings.unit);
  const all = useAppSelector((state) => state.body);
  const [range, setRange] = useState<ChartRange>("year");
  const [shown, setShown] = useState(PAGE);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [now] = useState(Date.now);
  const [calculating, setCalculating] = useState(false);
  const [viewingPhotos, setViewingPhotos] = useState(false);
  const entries = entriesOf(Object.values(all), kind);
  const latest = entries.at(-1);
  const shownUnit = bodyUnit(kind, unit);
  const write = (value: number) => `${format.number(shownValue(kind, value, unit), 1)} ${shownUnit}`;
  const name = (key: BodyKind) => BODY_METRICS[key].label[language];
  const points = withinRange(
    entries.map(({ time, value }) => ({ time, value })),
    range,
    now,
  );

  const add = () =>
    setDraft({
      id: newId(),
      time: Date.now(),
      value: latest ? shownValue(kind, latest.value, unit) : null,
      stored: false,
    });
  const edit = (entry: BodyEntry) =>
    setDraft({ id: entry.id, time: entry.time, value: shownValue(kind, entry.value, unit), stored: true });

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
      <button type="button" className="button button--primary" onClick={add}>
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
                  <button type="button" className="row" onClick={() => edit(entry)}>
                    <span className="row__text">
                      <span>{format.day(entry.time)}</span>
                      {before && (
                        <small>{format.change(shownValue(kind, entry.value - before.value, unit), shownUnit)}</small>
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
      {draft && (
        <EntryForm
          draft={draft}
          label={`${name(kind)} (${shownUnit})`}
          kind={kind}
          onClose={() => setDraft(null)}
          onChange={setDraft}
          onSave={(value, time) => {
            dispatch(bodySlice.actions.saved([{ id: draft.id, kind, time, value: storedValue(kind, value, unit) }]));
            setDraft(null);
          }}
          onRemove={() => {
            dispatch(bodySlice.actions.removed(draft.id));
            setDraft(null);
          }}
        />
      )}
    </>
  );
}

interface EntryFormProps {
  draft: Draft;
  label: string;
  kind: BodyKind;
  onClose: () => void;
  onChange: (draft: Draft) => void;
  onSave: (value: number, time: number) => void;
  onRemove: () => void;
}

function EntryForm({ draft, label, kind, onClose, onChange, onSave, onRemove }: EntryFormProps) {
  const m = useMessages();
  const [date, setDate] = useState(() => toDateInput(draft.time));
  const [confirming, setConfirming] = useState(false);
  const time = fromDateInput(date, draft.time);
  const value = isPlausible(kind, draft.value) ? draft.value : null;

  return (
    <Prompt title={draft.stored ? m.body.edit : m.body.add} onClose={onClose}>
      <NumberField
        stacked
        label={label}
        kind="decimal"
        value={draft.value}
        onChange={(next) => onChange({ ...draft, value: next })}
      />
      <label className="field">
        <span>{m.body.date}</span>
        <input
          type="date"
          className="textInput"
          value={date}
          max={toDateInput(Date.now())}
          onChange={(event) => setDate(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="button button--primary"
        disabled={value === null || time === null}
        onClick={() => onSave(value!, time!)}
      >
        {m.common.save}
      </button>
      {draft.stored && (
        <button
          type="button"
          className="button button--danger"
          onClick={() => (confirming ? onRemove() : setConfirming(true))}
        >
          {confirming ? m.body.confirmDelete : m.common.delete}
        </button>
      )}
    </Prompt>
  );
}
