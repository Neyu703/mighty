import { useRef, useState } from "react";
import { planImport } from "../../core/importing";
import type { WeightUnit } from "../../core/types";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises, selectWorkouts } from "../../store/selectors";
import { uiSlice } from "../../store/slices";
import { applyImport, openFile, restoreBackup, type OpenedFile } from "../dataTransfer";
import { ChoiceField } from "./ChoiceField";
import { Sheet } from "./Sheet";

/** One entry for everything that can come in: own backups and other trackers, previewed before saving. */
export function ImportButton({ className }: { className: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const input = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState<OpenedFile | null>(null);
  const tell = (text: string) => dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text } }));

  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>
        {m.settings.importData}
      </button>
      <input
        ref={input}
        type="file"
        accept=".csv,.json,text/csv,application/json"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            const result = openFile(await file.text().catch(() => ""), m);
            if (result.kind === "error") {
              tell(result.message);
            } else {
              setOpened(result);
            }
          }
        }}
      />
      {opened && opened.kind !== "error" && (
        <Preview
          opened={opened}
          onClose={() => setOpened(null)}
          onDone={(text) => {
            setOpened(null);
            tell(text);
          }}
        />
      )}
    </>
  );
}

interface PreviewProps {
  opened: Exclude<OpenedFile, { kind: "error" }>;
  onClose: () => void;
  onDone: (message: string) => void;
}

function Preview({ opened, onClose, onDone }: PreviewProps) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const defaultUnit = useAppSelector((state) => state.settings.unit);
  const known = useAppSelector(selectExercises);
  const workouts = useAppSelector(selectWorkouts);
  const [unit, setUnit] = useState<WeightUnit>(defaultUnit);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const plan =
    opened.kind === "tracker" ? planImport(opened.log, opened.log.unit ?? unit, known, workouts, mapping) : null;
  const found =
    opened.kind === "backup" ? opened.backup.workouts : [...(plan?.added ?? []), ...(plan?.completed ?? [])];
  const starts = found.map((workout) => workout.startedAt);
  const nothing = plan !== null && plan.added.length + plan.completed.length === 0;

  return (
    <Sheet
      title={m.settings.importData}
      onClose={onClose}
      closeIcon="close"
      closeLabel={m.common.cancel}
      canClose={() => !busy}
      footer={
        <button
          type="button"
          className="button button--primary"
          disabled={nothing || busy}
          aria-busy={busy}
          onClick={async () => {
            setBusy(true);
            onDone(await dispatch(opened.kind === "backup" ? restoreBackup(opened.backup, m) : applyImport(plan!, m)));
          }}
        >
          {busy ? m.settings.applying : m.settings.apply}
        </button>
      }
    >
      <section className="card">
        <h3 className="card__title">{opened.kind === "backup" ? m.settings.backupFile : opened.format.name}</h3>
        {opened.kind === "tracker" && opened.format.experimental && (
          <p className="hint">{m.settings.experimentalImport}</p>
        )}
        {plan ? (
          <>
            <p>
              {m.settings.previewNew(
                plan.added.length,
                plan.added.flatMap((w) => w.exercises.flatMap((e) => e.sets)).length,
              )}
            </p>
            {plan.completed.length > 0 && <p>{m.settings.previewCompleted(plan.completed.length)}</p>}
            {plan.unchanged > 0 && <p className="hint">{m.settings.previewThere(plan.unchanged)}</p>}
            {plan.unreadable > 0 && <p className="hint">{m.settings.previewUnreadable(plan.unreadable)}</p>}
          </>
        ) : (
          <p>{m.settings.previewBackup(found.length)}</p>
        )}
        {starts.length > 0 && (
          <p className="hint">
            {format.day(Math.min(...starts))} – {format.day(Math.max(...starts))}
          </p>
        )}
      </section>
      {opened.kind === "tracker" && opened.log.unit === null && (
        <fieldset className="fieldset">
          <legend>
            {m.settings.unitTitle} {m.settings.unitBody}
          </legend>
          <div className="chips" role="radiogroup">
            {(["kg", "lb"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                className="chip"
                aria-checked={unit === item}
                onClick={() => setUnit(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {plan && plan.unknown.length > 0 && (
        <>
          <h3 className="listTitle">{m.settings.unknownTitle}</h3>
          <p className="hint">{m.settings.unknownBody}</p>
          {plan.unknown.map((name) => (
            <ChoiceField
              key={name}
              stacked
              label={name}
              value={mapping[name] ?? ""}
              options={[
                { value: "", label: m.settings.createNew },
                ...known.map((item) => ({ value: item.id, label: item.name })),
              ]}
              onChange={(id) => setMapping((current) => ({ ...current, [name]: id }))}
            />
          ))}
        </>
      )}
    </Sheet>
  );
}
