export interface RankedItem {
  key: string;
  label: string;
  value: number;
  text: string;
}

/** Horizontal bars, each scaled to the largest, with label and value written out. */
export function RankedBars({ items, onPick }: { items: RankedItem[]; onPick?: (key: string) => void }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  return (
    <ul className="ranked">
      {items.map((item) => {
        const content = (
          <>
            <span>{item.label}</span>
            <strong>{item.text}</strong>
            <span className="ranked__track">
              <span style={{ width: `${max > 0 ? (item.value / max) * 100 : 0}%` }} />
            </span>
          </>
        );
        return (
          <li key={item.key}>
            {onPick ? (
              <button type="button" className="ranked__item" onClick={() => onPick(item.key)}>
                {content}
              </button>
            ) : (
              <div className="ranked__item">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
