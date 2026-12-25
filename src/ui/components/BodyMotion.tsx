import { useEffect, useRef, useState } from "react";
import type { MuscleUsage } from "../../data/muscles";
import { useMessages } from "../../i18n";
import { useFigureMessages } from "../../i18n/figure";
import type { MotionName } from "../../shared/three/figure/figure";
import { useAppSelector } from "../../store";
import { prefersStill } from "../../shared/ui/leave";
import type { MotionScene } from "./motionScene";

/** The figure doing the exercise. With reduced motion it stands still until asked to move. */
export function BodyMotion({ motion, usage }: { motion: MotionName; usage: MuscleUsage }) {
  const m = useMessages();
  const text = useFigureMessages();
  const sex = useAppSelector((state) => state.settings.sex);
  const host = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<MotionScene | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(() => !prefersStill());
  const [seen, setSeen] = useState(true);
  const muscles = useRef(usage);
  muscles.current = usage;

  useEffect(() => {
    const abort = new AbortController();
    let created: MotionScene | null = null;
    const give = () => {
      if (!abort.signal.aborted) {
        setScene(null);
        setFailed(true);
      }
    };
    setFailed(false);
    import("./motionScene")
      .then(({ createMotionScene }) =>
        createMotionScene(host.current!, sex, motion, muscles.current, abort.signal, give),
      )
      .then((result) => {
        if (abort.signal.aborted) {
          result.dispose();
          return;
        }
        created = result;
        setScene(result);
      })
      .catch(give);
    return () => {
      abort.abort();
      created?.dispose();
      setScene(null);
    };
  }, [sex, motion]);

  // Nothing is drawn while the figure is scrolled out of sight
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry!.isIntersecting));
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (playing && seen) {
      scene?.play();
    } else {
      scene?.pause();
    }
  }, [scene, playing, seen]);

  return (
    <>
      <div ref={host} className="model__stage">
        {!scene && <p className="model__status">{failed ? m.model.unavailable : m.common.loading}</p>}
      </div>
      <div className="chips chips--center">
        <button type="button" className="chip" disabled={!scene} onClick={() => setPlaying(!playing)}>
          {playing ? text.pause : text.play}
        </button>
      </div>
    </>
  );
}
