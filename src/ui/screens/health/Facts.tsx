export interface Fact {
  label: string;
  /** Null shows a dash. */
  value: string | null;
  hint?: string;
}

/** Labelled results of a calculator. */
export function Facts({ title, facts }: { title: string; facts: Fact[] }) {
  return (
    <>
      <h3 className="listTitle">{title}</h3>
      <dl className="list">
        {facts.map(({ label, value, hint }) => (
          <div key={label} className="row row--static">
            <dt className="row__text">
              <span>{label}</span>
              {hint && <small>{hint}</small>}
            </dt>
            <dd className="row__value">{value ?? "–"}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
