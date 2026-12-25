import { useEffect, useRef, useState } from "react";
import { useMessages } from "../../i18n";
import { useAppSelector } from "../../store";
import type { BodyScene, MuscleShades } from "./bodyScene";

/** Rotatable figure with painted muscles; three.js is loaded only when it is shown. */
export function BodyFigure({ shades }: { shades: MuscleShades }) {
  const m = useMessages();
  const sex = useAppSelector((state) => state.settings.sex);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<BodyScene | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [view, setView] = useState<"front" | "back">("front");
  const latest = useRef(shades);
  latest.current = shades;
  const key = JSON.stringify(shades);

  useEffect(() => {
    const abort = new AbortController();
    const lost = () => !abort.signal.aborted && setState("failed");
    import("./bodyScene")
      .then(({ createBodyScene }) => createBodyScene(host.current!, sex, latest.current, abort.signal, lost))
      .then((created) => {
        if (abort.signal.aborted) {
          created.dispose();
          return;
        }
        // The muscles may have changed while the model was loading
        created.paint(latest.current);
        scene.current = created;
        setState("ready");
      })
      .catch(() => !abort.signal.aborted && setState("failed"));
    return () => {
      abort.abort();
      scene.current?.dispose();
      scene.current = null;
      setState("loading");
    };
  }, [sex]);

  // Repainting keeps the loaded model and the angle it is turned to
  useEffect(() => scene.current?.paint(latest.current), [key]);
  useEffect(() => scene.current?.setView(view), [view]);

  return (
    <>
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
    </>
  );
}
