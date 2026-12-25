export interface RankedItem {
  key: string;
  label: string;
  value: number;
  text: string;
}

/** Horizontal bars, each scaled to the largest, with label and value written out. */
export function RankedBars({ items }: { items: RankedItem[] }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  return (
    <ul className="ranked">
      {items.map((item) => (
        <li key={item.key}>
          <span>{item.label}</span>
          <strong>{item.text}</strong>
          <span className="ranked__track">
            <span style={{ width: `${max > 0 ? (item.value / max) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
