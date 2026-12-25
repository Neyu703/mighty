/** Loads a 3D view when it is first shown. Nothing here imports three.js, so it costs the start nothing. */
import { useEffect, useRef, useState, type RefObject } from "react";
import { prefersStill } from "../ui/leave";

export interface Disposable {
  dispose(): void;
}

export interface LazyScene<View extends Disposable> {
  host: RefObject<HTMLDivElement | null>;
  /** Null while loading, without WebGL and with reduced motion: show the 2D fallback then. */
  view: View | null;
  /** False once it is certain that there will be no 3D view. */
  possible: boolean;
}

/**
 * @param create imports and builds the view; `onLost` puts the fallback back
 */
export function useScene<View extends Disposable>(
  create: (host: HTMLElement, onLost: () => void) => Promise<View>,
): LazyScene<View> {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View | null>(null);
  const [possible, setPossible] = useState(() => !prefersStill());
  const latest = useRef(create);
  latest.current = create;

  useEffect(() => {
    if (!possible) {
      return undefined;
    }
    let gone = false;
    let created: View | null = null;
    const give = () => {
      if (!gone) {
        setView(null);
        setPossible(false);
      }
    };
    latest
      .current(host.current!, give)
      .then((result) => {
        if (gone) {
          result.dispose();
          return;
        }
        created = result;
        setView(result);
      })
      .catch(give);
    return () => {
      gone = true;
      created?.dispose();
      setView(null);
    };
  }, [possible]);

  return { host, view, possible };
}
