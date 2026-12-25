export interface RankedItem {
  key: string;
  label: string;
  value: number;
  text: string;
  /** What a full bar stands for; the largest value of all items without it. */
  max?: number;
}

/** Horizontal bars, each scaled to the largest, with label and value written out. */
export function RankedBars({ items, onPick }: { items: RankedItem[]; onPick?: (key: string) => void }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  return (
    <ul className={items.some((item) => item.max !== undefined) ? "ranked ranked--targets" : "ranked"}>
      {items.map((item) => {
        const content = (
          <>
            <span>{item.label}</span>
            <strong>{item.text}</strong>
            <span className="ranked__track">
              <span style={{ width: `${Math.min(100, (item.value / ((item.max ?? max) || 1)) * 100)}%` }} />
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
