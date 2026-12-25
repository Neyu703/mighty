import { useEffect, useRef, useState } from "react";
import type { MuscleUsage } from "../../data/muscles";
import { useMessages } from "../../i18n";
import type { BodyScene } from "./bodyScene";

/** Rotatable figure showing which muscles an exercise trains; three.js is loaded only when it is shown. */
export function MuscleModel({ usage }: { usage: MuscleUsage }) {
  const m = useMessages();
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<BodyScene | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [view, setView] = useState<"front" | "back">("front");
  const key = `${usage.primary.join()}|${usage.secondary.join()}`;

  useEffect(() => {
    const abort = new AbortController();
    setState("loading");
    import("./bodyScene")
      .then(({ createBodyScene }) => createBodyScene(host.current!, usage, abort.signal))
      .then((created) => {
        if (abort.signal.aborted) {
          created.dispose();
          return;
        }
        scene.current = created;
        setState("ready");
        setView("front");
      })
      .catch(() => !abort.signal.aborted && setState("failed"));
    return () => {
      abort.abort();
      scene.current?.dispose();
      scene.current = null;
    };
    // The muscles only change when their names change
  }, [key]);

  useEffect(() => scene.current?.setView(view), [view]);

  return (
    <div className="model">
      <div ref={host} className="model__stage">
        {state !== "ready" && (
          <p className="model__status">{state === "loading" ? m.common.loading : m.model.unavailable}</p>
        )}
      </div>
      <div className="chips chips--center" role="radiogroup" aria-label={m.model.view}>
        {(["front", "back"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={view === item}
            className="chip"
            onClick={() => setView(item)}
          >
            {m.model[item]}
          </button>
        ))}
      </div>
      <dl className="model__legend">
        {(["primary", "secondary"] as const).map(
          (role) =>
            usage[role].length > 0 && (
              <div key={role}>
                <dt className={`model__${role}`}>{m.model[role]}</dt>
                <dd>{usage[role].map((muscle) => m.muscles[muscle]).join(", ")}</dd>
              </div>
            ),
        )}
      </dl>
    </div>
  );
}
