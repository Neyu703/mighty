import { useState } from "react";
import { formatClock } from "../../core/units";
import type { RestTimer } from "../../core/types";
import { useAppSelector } from "../../store";
import { useNow } from "./RestBar";

/** The pause between two sets: its planned length, and a running countdown while it is the current one. */
export function RestLine({ setId, seconds, done }: { setId: string; seconds: number; done: boolean }) {
  const rest = useAppSelector((state) => (state.editor.rest?.setId === setId ? state.editor.rest : null));
  return rest ? (
    <Running key={`${rest.endsAt}`} rest={rest} />
  ) : (
    <p className={`restLine${done ? " restLine--done" : ""}`}>{formatClock(seconds)}</p>
  );
}

function Running({ rest }: { rest: RestTimer }) {
  const now = useNow(true);
  // Fixed at mount: the CSS animation runs on its own from there, without repainting per tick
  const [elapsed] = useState(() => rest.totalSeconds - (rest.endsAt - Date.now()) / 1000);
  return (
    <p className="restLine restLine--running">
      <span
        className="restLine__fill"
        style={{ animationDuration: `${rest.totalSeconds}s`, animationDelay: `${-elapsed}s` }}
      />
      <span className="restLine__time">{formatClock(Math.max(0, Math.ceil((rest.endsAt - now) / 1000)))}</span>
    </p>
  );
}
