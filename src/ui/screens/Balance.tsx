import { balancesOf, type MuscleSets } from "../../core/insights";
import { useFormat, useMessages } from "../../i18n";

/** Push against pull and upper against lower body, over the span of the sets given. */
export function Balance({ muscles }: { muscles: MuscleSets[] }) {
  const m = useMessages();
  const format = useFormat();
  const balances = balancesOf(muscles);
  if (balances.length === 0) {
    return null;
  }
  return (
    <>
      <h2 className="listTitle">{m.balance.title}</h2>
      <section className="card">
        {balances.map(({ pair, sets, share, lacking }) => (
          <div key={pair.join()} className="balance">
            <p className="balance__sides">
              {pair.map((group, side) => (
                <span key={group}>
                  {m.balance.groups[group]} <strong>{format.number(sets[side]!, 0)}</strong>
                </span>
              ))}
            </p>
            <div className="balance__bar" aria-hidden="true">
              <span style={{ width: `${share * 100}%` }} />
            </div>
            <p className="hint">{lacking ? m.balance.lacking[lacking] : m.balance.even}</p>
          </div>
        ))}
        <p className="hint">{m.balance.explanation}</p>
      </section>
    </>
  );
}
