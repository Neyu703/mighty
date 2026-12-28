import type { ReactNode } from "react";
import type { SetField } from "../../data/measurements";
import { effortMark } from "../../core/effort";
import type { SetEntry, WeightUnit, WorkoutExercise } from "../../core/types";
import { restOf } from "../../core/workout";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { uiSlice, type Target } from "../../store/slices";
import { useCollapse } from "../../shared/ui/useCollapse";
import { SwipeRow } from "../../shared/ui/SwipeRow";
import { filled, toggleSet } from "../actions";
import { setSummary } from "../setValues";
import { Icon } from "./Icon";
import { RestLine } from "./RestLine";
import { SetCell } from "./SetCell";
import { SetTimer } from "./SetTimer";

/** What every row of one exercise shows in the same way. */
export interface SetColumns {
  fields: SetField[];
  /** Machine readings, on their own line. */
  extras: SetField[];
  unit: WeightUnit;
  /** The rep target of the exercise. */
  reps: [number, number] | null;
  label: (field: SetField) => string;
}

interface SetRowProps {
  target: Target;
  entry: WorkoutExercise;
  set: SetEntry;
  position: number;
  /** Number or type letter on the button that opens the set menu. */
  mark: string;
  /** The same set last time. */
  last: SetEntry | null | undefined;
  record: boolean;
  /** Reps missing for a record with this set, 0 for one as planned; null says nothing. */
  reach: number | null;
  columns: SetColumns;
  /** Added while the screen was already open, so it grows in. */
  appear: boolean;
  leaving: boolean;
  /** Offers the stopwatch. */
  timed: boolean;
  shaken: boolean;
  onShakeEnd: () => void;
  /** Ticking was refused, because values are missing. */
  onMissing: () => void;
  restOpen: boolean;
  onToggleRest: () => void;
  onOpenMenu: (anchor: HTMLElement) => void;
  onRemove: () => void;
  onChange: (set: SetEntry, changes: Partial<SetEntry>, keep?: boolean) => void;
}

/** One set with its values, the stopwatch and the pause after it. */
export function SetRow({
  target,
  entry,
  set,
  position,
  mark,
  last,
  record,
  reach,
  columns,
  appear,
  leaving,
  timed,
  shaken,
  onShakeEnd,
  onMissing,
  restOpen,
  onToggleRest,
  onOpenMenu,
  onRemove,
  onChange,
}: SetRowProps) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const { fields, extras, unit, reps, label } = columns;

  const tick = () => {
    dispatch(uiSlice.actions.uiChanged({ field: null }));
    if (!dispatch(toggleSet(target, entry.id, set.id))) {
      onMissing();
    }
  };

  const cell = (field: SetField) => (
    <SetCell
      key={field}
      target={target}
      entryId={entry.id}
      set={set}
      position={position}
      last={last}
      field={field}
      label={label(field)}
      unit={unit}
      reps={reps}
      extra={extras.includes(field)}
    />
  );

  const marks = [
    record && m.editor.recordMark,
    set.side && m.editor.sideMarks[set.side],
    set.rpe !== null && effortMark(set.rpe, settings.effortScale),
  ].filter((small): small is string => Boolean(small));

  return (
    <SetBlock done={set.done} appear={appear} leaving={leaving}>
      <SwipeRow label={m.editor.removeSet} leaving={leaving} onRemove={onRemove}>
        <div className={`sets__row${shaken ? " sets__row--missing" : ""}`} onAnimationEnd={onShakeEnd}>
          <button
            type="button"
            className={`sets__mark sets__mark--${set.type}${record ? " sets__mark--record" : ""}`}
            // Says what is written on the button too, for those who name it to the voice control. A working
            // set shows its own count, which warm-ups do not move on
            aria-label={`${m.editor.set} ${position + 1}, ${[m.editor.types[set.type], ...(set.type === "normal" ? [mark] : []), ...marks].join(" ")}`}
            onClick={(event) => onOpenMenu(event.currentTarget)}
          >
            {mark}
            {marks.map((small) => (
              <small key={small}>{small}</small>
            ))}
          </button>
          {settings.showPrevious && (
            <button
              type="button"
              className="sets__previous"
              aria-label={`${m.editor.previous}, ${m.editor.set} ${position + 1}: ${last ? format.decimals(setSummary(last, unit)) : "–"}`}
              disabled={!last}
              onClick={() =>
                last &&
                onChange(
                  set,
                  filled([...fields, ...extras], { weight: null, reps: null, distance: null, seconds: null }, last),
                  true,
                )
              }
            >
              {last ? format.decimals(setSummary(last, unit)) : "–"}
            </button>
          )}
          {fields.map(cell)}
          {target !== "template" && (
            <button
              type="button"
              className="sets__tick"
              aria-pressed={set.done}
              aria-label={`${set.done ? m.editor.untick : m.editor.tick}, ${m.editor.set} ${position + 1}`}
              title={set.done ? m.editor.untick : m.editor.tick}
              onClick={tick}
            >
              <Icon name="check" />
            </button>
          )}
        </div>
      </SwipeRow>
      {reach !== null && <p className="sets__reach">{m.editor.recordReach(reach)}</p>}
      {extras.length > 0 && <div className="sets__extras">{extras.map(cell)}</div>}
      {timed && <SetTimer entryId={entry.id} set={set} />}
      {(restOf(settings, entry.restSeconds, set) > 0 || (set.restSeconds ?? null) !== null) && (
        <RestLine
          target={target}
          entryId={entry.id}
          set={set}
          number={position + 1}
          seconds={restOf(settings, entry.restSeconds, set)}
          open={restOpen}
          onToggle={onToggleRest}
        />
      )}
    </SetBlock>
  );
}

interface SetBlockProps {
  done: boolean;
  appear: boolean;
  leaving: boolean;
  children: ReactNode;
}

/** A set with what belongs under it; grows in when added and folds away when removed. */
function SetBlock({ done, appear, leaving, children }: SetBlockProps) {
  const ref = useCollapse<HTMLDivElement>(appear, leaving);
  return (
    <div ref={ref} className={`set${done ? " set--done" : ""}`}>
      {children}
    </div>
  );
}
