import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { blocksOf } from "../../core/workout";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { editorSlice, type Target } from "../../store/slices";
import "./dragReorder.scss";

const HOLD_MS = 400;
/** More movement than this before the hold is over is a scroll, not a drag. */
const SLOP_PX = 8;
const ROW_PX = 64;
const EDGE_PX = 72;

interface Drag {
  from: number;
  to: number;
  /** Where the finger is, to let the dragged row follow it. */
  y: number;
}

/**
 * Long press on an exercise header collapses the list to one row per exercise or superset, to be
 * dragged to its new place. The menu keeps "move up" and "move down" for everyone who cannot drag.
 */
export function DragReorder({ target, children }: { target: Target; children: ReactNode }) {
  const dispatch = useAppDispatch();
  const entries = useAppSelector((state) => state.editor[target]?.exercises);
  const exercises = useAppSelector(selectExerciseMap);
  const [drag, setDrag] = useState<Drag | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const blocks = blocksOf(entries ?? []);

  const press = (event: PointerEvent<HTMLDivElement>) => {
    const head = (event.target as Element).closest(".exercise__head");
    if (!head || (event.target as Element).closest(".exercise__more") || !event.isPrimary || blocks.length < 2) {
      return;
    }
    const card = head.closest(".exercise")!;
    const index = [...event.currentTarget.querySelectorAll(".exercise")].indexOf(card);
    const from = blocks.findIndex((block) => block.includes(entries![index]!));
    const start = { x: event.clientX, y: event.clientY };
    let current: Drag | null = null;

    const move = (next: globalThis.PointerEvent) => {
      if (!current) {
        if (Math.hypot(next.clientX - start.x, next.clientY - start.y) > SLOP_PX) {
          end();
        }
        return;
      }
      const box = list.current;
      if (!box) {
        return;
      }
      const bounds = box.getBoundingClientRect();
      if (next.clientY < bounds.top + EDGE_PX) {
        box.scrollTop -= ROW_PX / 4;
      } else if (next.clientY > bounds.bottom - EDGE_PX) {
        box.scrollTop += ROW_PX / 4;
      }
      const row = Math.floor((next.clientY - bounds.top + box.scrollTop) / ROW_PX);
      current = { ...current, y: next.clientY, to: Math.min(blocks.length - 1, Math.max(0, row)) };
      setDrag(current);
    };
    // The page must not scroll under a finger that is dragging
    const hold = (next: TouchEvent) => current && next.preventDefault();
    const swallow = (next: Event) => {
      next.preventDefault();
      next.stopPropagation();
    };
    const release = (next: globalThis.PointerEvent) => {
      if (current) {
        // The finger coming up must not also open the exercise
        window.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 100);
        if (next.type === "pointerup" && current.to !== current.from) {
          dispatch(editorSlice.actions.blockMoved({ target, from: current.from, to: current.to }));
        }
      }
      end();
    };
    const timer = window.setTimeout(() => {
      current = { from, to: from, y: start.y };
      navigator.vibrate?.(15);
      setDrag(current);
    }, HOLD_MS);
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("touchmove", hold);
      setDrag(null);
    };
    stop.current();
    stop.current = end;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("touchmove", hold, { passive: false });
  };

  const order = blocks.map((_, index) => index);
  if (drag) {
    order.splice(drag.from, 1);
    order.splice(drag.to, 0, drag.from);
  }

  return (
    <div className="dragReorder" onPointerDown={press} onContextMenu={(event) => drag && event.preventDefault()}>
      {children}
      {drag && (
        <div className="dragReorder__layer" aria-hidden="true">
          <ol ref={list} className="dragReorder__list">
            {order.map((index) => (
              <li
                key={blocks[index]![0]!.id}
                className={`dragReorder__row${index === drag.from ? " dragReorder__row--held" : ""}`}
              >
                {blocks[index]!.map((entry) => exercises.get(entry.exerciseId)?.name ?? "?").join(" + ")}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
