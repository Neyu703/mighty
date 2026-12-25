import { fittedBlock, type BlockWeek } from "../../core/block";
import { BLOCK } from "../../data/block";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import { effortText } from "./effortText";

interface BlockEditorProps {
  block: BlockWeek[] | undefined;
  weeks: number;
  onChange: (block: BlockWeek[] | undefined) => void;
}

/** Turns a programme into a block and sets the numbers of every week. */
export function BlockEditor({ block, weeks, onChange }: BlockEditorProps) {
  const m = useMessages();
  const scale = useAppSelector((state) => state.settings.effortScale);
  const shown = block && fittedBlock(block, weeks);
  const change = (index: number, changes: Partial<BlockWeek>) =>
    onChange(shown!.map((week, position) => (position === index ? { ...week, ...changes } : week)));
  const stepper = (
    label: string,
    text: string,
    value: number,
    range: [number, number],
    set: (next: number) => void,
  ) => (
    <div className="block__stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="chip"
        aria-label={m.block.less(label)}
        disabled={value <= range[0]}
        onClick={() => set(value - 1)}
      >
        −
      </button>
      <span>{text}</span>
      <button
        type="button"
        className="chip"
        aria-label={m.block.more(label)}
        disabled={value >= range[1]}
        onClick={() => set(value + 1)}
      >
        +
      </button>
    </div>
  );

  return (
    <>
      <label className="row row--static">
        <span className="row__text">{m.block.ramp}</span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={block !== undefined}
          onChange={(event) => onChange(event.target.checked ? fittedBlock([], weeks) : undefined)}
        />
      </label>
      {shown && (
        <ol className="list block">
          {shown.map((week, index) => (
            <li key={index} className="block__week">
              <div className="block__head">
                <span>{m.block.week(index + 1)}</span>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={week.deload}
                  onClick={() => change(index, { deload: !week.deload })}
                >
                  {m.block.deload}
                </button>
              </div>
              {!week.deload && (
                <div className="block__numbers">
                  {stepper(
                    `${m.block.week(index + 1)}, ${m.block.setsLabel}`,
                    m.block.sets(week.sets),
                    week.sets,
                    [-BLOCK.maxSetChange, BLOCK.maxSetChange],
                    (sets) => change(index, { sets }),
                  )}
                  {stepper(
                    `${m.block.week(index + 1)}, ${m.block.rirLabel}`,
                    effortText(week.rir, scale, m),
                    week.rir,
                    [0, BLOCK.maxRir],
                    (rir) => change(index, { rir }),
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
