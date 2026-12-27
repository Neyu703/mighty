import { useEffect, useRef, useState } from "react";
import { motionFor, type Motion } from "../../core/motion";
import { useMessages } from "../../i18n";
import type { MotionScene } from "../../shared/three/motion/motionScene";
import { prefersStill } from "../../shared/ui/leave";
import { useAppSelector } from "../../store";
import { Icon } from "../../ui/components/Icon";
import { SHADES, shadeMode } from "../../ui/components/muscleShades";
import "./motion.scss";

const SLOW = 0.5;
/** Steps of the slider over the whole movement. */
const STEPS = 100;

interface MotionFigureProps {
  exerciseId: string;
  name: string;
}

/** The movement of an exercise as a figure that can be turned; renders nothing for exercises without one. */
export function MotionFigure({ exerciseId, name }: MotionFigureProps) {
  const motion = motionFor(exerciseId);
  const sex = useAppSelector((state) => state.settings.sex);
  const [attempt, setAttempt] = useState(0);
  return (
    motion && (
      <Player
        key={`${exerciseId} ${sex} ${attempt}`}
        motion={motion}
        name={name}
        onRetry={() => setAttempt(attempt + 1)}
      />
    )
  );
}

function Player({ motion, name, onRetry }: { motion: Motion; name: string; onRetry: () => void }) {
  const m = useMessages();
  const sex = useAppSelector((state) => state.settings.sex);
  const host = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [scene, setScene] = useState<MotionScene | null>(null);
  const [failed, setFailed] = useState(false);
  // With reduced motion nothing moves until it is asked to
  const [playing, setPlaying] = useState(() => !prefersStill());
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    let created: MotionScene | null = null;
    const fail = () => {
      if (!abort.signal.aborted) {
        setScene(null);
        setFailed(true);
      }
    };
    import("../../shared/three/motion/motionScene")
      .then(({ createMotionScene }) =>
        createMotionScene(host.current!, {
          ...motion,
          sex,
          tint: SHADES[shadeMode()].primary,
          signal: abort.signal,
          // Past React: this happens on every frame
          onProgress: (progress) => {
            slider.current!.value = String(progress * STEPS);
          },
          onLost: fail,
        }),
      )
      .then((result) => {
        if (abort.signal.aborted) {
          result.dispose();
          return;
        }
        created = result;
        setScene(result);
      })
      .catch(fail);
    return () => {
      abort.abort();
      created?.dispose();
    };
  }, []);

  useEffect(() => {
    if (playing) {
      scene?.play(slow ? SLOW : 1);
    } else {
      scene?.pause();
    }
  }, [scene, playing, slow]);

  if (failed) {
    return (
      <section className="card motion">
        <p className="hint" role="status">
          {m.motion.unavailable}
        </p>
        <button type="button" className="button" onClick={onRetry}>
          {m.motion.retry}
        </button>
      </section>
    );
  }
  return (
    <section className="card motion" aria-label={m.motion.label(name)}>
      <div ref={host} className="motion__stage" aria-busy={!scene}>
        {!scene && <p className="motion__status">{m.common.loading}</p>}
      </div>
      <div className="motion__controls">
        <button
          type="button"
          className="motion__play"
          disabled={!scene}
          aria-label={playing ? m.motion.pause : m.motion.play}
          onClick={() => setPlaying(!playing)}
        >
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <input
          ref={slider}
          type="range"
          className="motion__position"
          aria-label={m.motion.position}
          min={0}
          max={STEPS}
          step={1}
          defaultValue={0}
          disabled={!scene}
          onChange={(event) => {
            setPlaying(false);
            scene?.seek(event.target.valueAsNumber / STEPS);
          }}
        />
        <button type="button" className="chip" disabled={!scene} aria-pressed={slow} onClick={() => setSlow(!slow)}>
          {m.motion.slow}
        </button>
      </div>
    </section>
  );
}
